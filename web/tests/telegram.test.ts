import test, { afterEach, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
// @ts-ignore plain JavaScript module
import { GET, POST } from '../../api/telegram.mjs';

const repo = new URL('../../', import.meta.url);
const catalog = JSON.parse(readFileSync(new URL('web/public/catalog.json', repo), 'utf8'));
const secret = createHash('sha256').update('webhook token').digest('hex');

let calls: { method: string; body: any }[];
let refuse: Record<string, number>;

beforeEach(() => {
  calls = [];
  refuse = {};
  process.env.TELEGRAM_BOT_TOKEN = 'token';
  mock.method(console, 'error', () => {});
  mock.method(globalThis, 'fetch', async (url: string, init?: any) => {
    if (!url.startsWith('https://api.telegram.org/bottoken/')) {
      calls.push({ method: 'download', body: { url } });
      return new Response('file');
    }
    const method = url.split('/').pop()!;
    const form = init.body instanceof FormData;
    calls.push({ method: form ? 'upload' : method, body: form ? Object.fromEntries(init.body) : JSON.parse(init.body) });
    const code = refuse[form ? 'upload' : method];
    return Response.json(code ? { ok: false, error_code: code, description: 'refused' } : { ok: true, result: {} });
  });
});
afterEach(() => mock.restoreAll());

const post = (update: unknown, header = secret) =>
  POST(new Request('https://site.test/api/telegram', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': header }, body: JSON.stringify(update) }));
const type = async (text: string, chat = 'private') => {
  calls = [];
  await post({ message: { text, chat: { id: 7, type: chat } } });
  return calls;
};
const tap = async (data: string) => {
  calls = [];
  await post({ callback_query: { id: '1', data, message: { message_id: 5, chat: { id: 7, type: 'private' } } } });
  return calls.filter((c) => c.method !== 'answerCallbackQuery');
};
const methods = () => calls.map((c) => c.method);
const buttonsOf = (body: any) => (body.reply_markup?.inline_keyboard ?? []).flat();
const buttonFor = async (query: string, position = 0) => buttonsOf((await type(query))[0].body)[position].callback_data;

test('only Telegram can use the webhook, and nothing runs without a token', async () => {
  for (const header of ['', 'x', secret.replace(/.$/, 'g')]) assert.equal((await post({ message: { text: '/start', chat: { id: 7, type: 'private' } } }, header)).status, 403);
  delete process.env.TELEGRAM_BOT_TOKEN;
  assert.equal((await post({})).status, 503);
  assert.equal((await GET()).status, 503);
  assert.equal(calls.length, 0);
});

test('an update that breaks the bot is still answered with 200, so Telegram does not repeat it', async () => {
  assert.equal((await post(null)).status, 200);
  assert.equal((await post({ edited_message: {} })).status, 200);
});

test('every button works, fits the limits of Telegram, and every file can be reached', async () => {
  const seen = new Set<string>();
  const delivered = new Set<string>();
  const queue = ['m', 'h', 'y', 't', 'f'];
  for (let data = queue.pop(); data !== undefined; data = queue.pop()) {
    if (seen.has(data)) continue;
    seen.add(data);
    const sent = await tap(data);
    assert.ok(sent.length > 0, `${data} leads nowhere`);
    for (const { method, body } of sent) {
      const buttons = buttonsOf(body);
      assert.ok((body.text ?? body.caption ?? '').length <= (body.caption ? 1024 : 4096), `${data}: text too long`);
      assert.ok(buttons.length <= 100, `${data}: too many buttons`);
      for (const b of buttons) {
        assert.ok(b.text.length > 0, `${data}: empty button`);
        if (b.url) assert.match(b.url, /^https:\/\/\S+$/);
        else {
          assert.ok(Buffer.byteLength(b.callback_data) <= 64, `${b.callback_data} is over 64 bytes`);
          queue.push(b.callback_data);
        }
      }
      if (method !== 'editMessageText') delivered.add(decodeURIComponent(body.document ?? body.photo ?? body.url ?? buttons[0]?.url ?? '').replace(/^.*?(@main|\/main)\//, ''));
      if (method === 'upload') delivered.add(body.document.name);
    }
  }
  const reached = (d: any) => delivered.has(d.relative_path) || delivered.has(d.filename);
  const syllabusPdf = new Set(catalog.documents.filter((d: any) => d.category === 'Syllabus' && d.file_type === 'PDF').map((d: any) => d.subject_id));
  const missing = catalog.documents.filter((d: any) => !reached(d) && !(d.category === 'Syllabus' && d.file_type === 'MD' && syllabusPdf.has(d.subject_id)));
  assert.deepEqual(missing.map((d: any) => d.relative_path), []);
  const bundled = [...delivered].filter((path) => path.startsWith('web/public/') || path.startsWith('GATE_'));
  assert.ok(bundled.length >= 26 + 128 + 6, `${bundled.length} GATE files`);
  for (const path of bundled) assert.ok(existsSync(new URL(path.split('/').map(encodeURIComponent).join('/'), repo)), path);
});

test('typed questions find the right thing', async () => {
  const first = async (query: string) => (await type(query))[0].body.text as string;
  assert.match(await first('dsp'), /^<b>Digital Signal Processing<\/b> \(EAEPC502\)/);
  assert.match(await first('/syllabus@gate76_bot EAEPC401'), /EAEPC401 Study Syllabus Unofficial/);
  assert.match(await first('EAEPC404 end sem 2026'), /1 file\n\n1\. 2026 End Semester EAEPC404/);
  assert.match(await first('4th sem mid-sem papers'), /2026 Mid Semester EAEPC401/);
  assert.doesNotMatch(await first('4th sem mid-sem papers'), /End Semester/);
  assert.match(await first('sns notes'), /EAEPC302/);
  assert.match(await first('sem 5'), /^<b>Semester 5<\/b>/);
  assert.match(await first('sem 2'), /no material for semester 2/);
  assert.match(await first('control sistem mid sem'), /No exact match[\s\S]*Mid Semester EAEPC603/);
  assert.match(await first('books control systems'), /Control Systems[\s\S]*Nothing of that kind here yet/);
  assert.match(await first('zzzz'), /^Nothing found/);
  assert.match(await first('books signals'), /Roddy &amp; Coolen/, 'titles are escaped');
  assert.match(await first('hello'), /^<b>NSUT ECAM study material/);
  assert.match(await first('/gate'), /^<b>GATE EC papers/);
  assert.match(await first('gate topic wise'), /^<b>GATE questions by topic/);
  assert.match(await first('/gate 2005'), /^<b>GATE EC papers/, 'no official paper for that year');
  const summer = await first('computer networks summer end sem');
  assert.match(summer, /Summer End Semester/);
  assert.doesNotMatch(summer, /Mid Semester|\d{4} End Semester/);
  assert.doesNotMatch(await first('sns unit 3 notes'), /Unit 2/);
  assert.match(await first('syllabus sns'), /\(EAEPC302, web page\)/);
  assert.match(await first('/pyq'), /^Which subject/);
  assert.match(await first('x'.repeat(5000)), /^Nothing found/);
});

test('a long question still fits in its buttons and pages', async () => {
  const [{ body }] = await type('Please send me all the notes and slides of signals and systems for my semester 3 exam tomorrow');
  const next = buttonsOf(body).find((b: any) => b.text === 'Next').callback_data;
  assert.ok(Buffer.byteLength(next) <= 64, next);
  assert.match((await tap(next))[0].body.text, /page 2 of/);
});

test('a GATE year sends the paper, its key and the print version', async () => {
  assert.deepEqual((await type('/gate 2024')).map((c) => c.body.document.split('/').pop()), ['GATE_EC_2024_Question_Paper.pdf', 'GATE_EC_2024_Answer_Key.pdf', 'GATE_EC_2024_Compact.pdf']);
  const [paper, print, ...rest] = await type('gate paper 2015');
  assert.match(paper.body.caption, /key inside the paper/);
  assert.match(print.body.document, /GATE_EC_2015_Compact\.pdf$/);
  assert.equal(rest.length, 0);
});

test('files go by link, then by upload, then as a download button', async () => {
  const pdf = await buttonFor('EAEPC404 end sem 2026');
  await tap(pdf);
  assert.deepEqual(methods(), ['answerCallbackQuery', 'sendDocument']);

  refuse = { sendDocument: 400 };
  await tap(pdf);
  assert.deepEqual(methods(), ['answerCallbackQuery', 'sendDocument', 'download', 'upload']);

  refuse = { sendDocument: 400, upload: 413 };
  const [, , , last] = await tap(pdf);
  assert.match(last.body.reply_markup.inline_keyboard[0][0].url, /^https:\/\/raw\.githubusercontent\.com\/.+EAEPC404\.pdf$/);

  refuse = { sendDocument: 403 };
  await tap(pdf);
  assert.deepEqual(methods(), ['answerCallbackQuery', 'sendDocument'], 'stops when the person blocked the bot');
});

test('slides and files over 20 MB are uploaded, files over 50 MB and textbooks are links', async () => {
  const key = (match: (d: any) => boolean) => `d:${createHash('sha1').update(catalog.documents.find(match).relative_path).digest('hex').slice(0, 10)}`;
  const MB = 1024 * 1024;
  const notes = (d: any) => !/Textbooks|Sedra/.test(d.relative_path);
  for (const match of [(d: any) => d.file_type === 'PPTX', (d: any) => notes(d) && d.size_bytes > 20 * MB && d.size_bytes < 45 * MB]) {
    await tap(key(match));
    assert.deepEqual(methods(), ['answerCallbackQuery', 'download', 'upload']);
  }
  for (const match of [(d: any) => notes(d) && d.size_bytes > 50 * MB, (d: any) => d.category === 'Textbooks' && d.size_bytes < MB * 10]) {
    await tap(key(match));
    assert.deepEqual(methods(), ['answerCallbackQuery', 'sendMessage']);
  }
});

test('in groups the bot answers commands and leaves the conversation alone', async () => {
  assert.equal((await type('dsp notes please', 'supergroup')).length, 0);
  assert.equal((await type('/notes dsp', 'supergroup')).length, 1);
});

test('a button for a file that is gone says so', async () => {
  for (const data of ['d:0000000000', 'c:bad:mid:0', 'constructor', '']) {
    assert.deepEqual(await tap(data), []);
    assert.equal(calls[0].body.show_alert, true, data);
  }
});

test('opening the function registers the webhook with the secret, and the texts fit', async () => {
  const res = await GET();
  assert.equal((await res.json()).on, true);
  const sent = Object.fromEntries(calls.map((c) => [c.method, c.body]));
  assert.equal(sent.setWebhook.url, 'https://study-material-five.vercel.app/api/telegram');
  assert.equal(sent.setWebhook.secret_token, secret);
  for (const { command, description } of sent.setMyCommands.commands) {
    assert.match(command, /^[a-z0-9_]{1,32}$/);
    assert.ok(description.length <= 256);
  }
  assert.ok(sent.setMyDescription.description.length <= 512);
  assert.ok(sent.setMyShortDescription.short_description.length <= 120);
  refuse = { setWebhook: 401 };
  assert.equal((await GET()).status, 502);
});

test('GATE study guides and syllabus are found', async () => {
  for (const text of ['/formulas', 'gate syllabus', 'gate 2027 syllabus', 'gate guide', 'gate study plan']) {
    const [{ method, body }] = await type(text);
    assert.equal(method, 'sendMessage', text);
    assert.match(body.text, /GATE EC study plan/, text);
  }
  assert.equal((await type('/formulas'))[0].body.text.includes('GATE 2027 EC syllabus (official)'), true);
  assert.deepEqual((await type('gate 2024')).map((c) => c.method).filter((m) => m === 'sendDocument').length, 3, 'papers still come by year');
});

test('ISRO papers are found by post, branch, centre and year', async () => {
  const [{ body }] = await type('/isro');
  assert.match(body.text, /^<b>ISRO papers/);
  assert.deepEqual(buttonsOf(body).slice(0, 4).map((b: any) => b.callback_data), ['i:0:0', 'i:1:0', 'i:2:0', 'i:3:0']);
  const first = async (query: string) => (await type(query))[0].body.text as string;
  assert.match(await first('isro electronics 2025'), /ISRO central 2025: Scientist\/Engineer SC, Electronics\n[\s\S]*Electronics: answer key/);
  assert.doesNotMatch(await first('isro ece 2025'), /VSSC|2024|No exact match/);
  assert.match(await first('isro cse technical assistant'), /PRL 2025: Technical Assistant/);
  assert.match(await first('isro lpsc'), /LPSC 2026[\s\S]*LPSC 2016/);
  assert.doesNotMatch(await first('digital communication end sem'), /ISRO/);
  assert.equal((await tap('i:9:0'))[0]?.method === 'editMessageText' && /ISRO, /.test((await tap('i:9:0'))[0].body.text), false);
  const paper = buttonsOf((await tap('i:0:0'))[0].body)[0].callback_data;
  const [sent] = await tap(paper);
  assert.equal(sent.method, 'sendDocument');
  assert.match(sent.body.document, /ISRO_Previous_Year_Papers\/Scientist_Engineer_SC\/Electronics\/ICRB_2025_SC_Electronics\.pdf$/);
});
