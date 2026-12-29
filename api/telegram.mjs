import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { GATE_PAPERS } from '../web/src/lib/gatePapers.mjs';
import { ISRO_PAPERS } from '../web/src/lib/isroPapers.mjs';

// Telegram bot that finds the site's study material and sends the files.
// Needs TELEGRAM_BOT_TOKEN. After setting or changing it, redeploy and open /api/telegram once: that points
// Telegram at this function and publishes the command list.

const SITE = 'https://study-material-five.vercel.app';
const CDN = 'https://cdn.jsdelivr.net/gh/punitr2007/Study-Material@main';
const GITHUB = 'https://github.com/punitr2007/Study-Material/blob/main';

const MB = 1024 * 1024;
/** Telegram fetches a PDF by link up to 20 MB and a photo up to 5 MB. Other types must be uploaded. */
const LINK_LIMIT = { PDF: 20 * MB, JPG: 5 * MB, JPEG: 5 * MB };
/** Telegram accepts uploads up to 50 MB. */
const UPLOAD_LIMIT = 49e6;
const PAGE_SIZE = 10;
/** A button carries at most 64 bytes, and "q:999:" needs six of them. */
const QUERY_LENGTH = 58;

const COMMANDS = [
  ['sem', 'Subjects of a semester, e.g. /sem 4'],
  ['pyq', 'Question papers, e.g. /pyq control systems'],
  ['syllabus', 'Syllabus and course code proof, e.g. /syllabus EAEPC401'],
  ['notes', 'Notes and slides, e.g. /notes digital communication'],
  ['books', 'Textbooks, e.g. /books signals'],
  ['practice', 'Assignments and practice, e.g. /practice probability'],
  ['gate', 'GATE EC paper and official key, e.g. /gate 2024'],
  ['topics', 'GATE questions by topic, with solutions'],
  ['formulas', 'GATE study guides and formula sheets'],
  ['isro', 'ISRO papers, e.g. /isro electronics 2025'],
  ['help', 'How to use this bot'],
];

const GROUPS = {
  syllabus: 'Syllabus',
  mid: 'Mid-sem papers',
  end: 'End-sem papers',
  summer: 'Summer papers',
  notes: 'Notes and slides',
  books: 'Textbooks',
  practice: 'Assignments and practice',
  lab: 'Lab manuals',
  guide: 'Guides and rules',
};
const GROUP_OF_CATEGORY = {
  Syllabus: 'syllabus',
  downloaded_notes: 'notes', Handwritten_Notes: 'notes', Lecture_Slides: 'notes', Lecture_Slides_Prof_Razavi: 'notes', Complete_Course_Reference: 'notes',
  Lab_Manuals_and_Experiments: 'lab',
  Guides: 'guide', Official_Documents: 'guide',
};
const PAPERS = ['mid', 'end', 'summer'];

/** Words that choose a kind of file instead of being searched for. The commands above use the same words. */
const KIND_WORDS = {
  gate: /\bgate\b/g,
  isro: /\bisro\b/g,
  mid: /\bmid ?(sem(ester)?|term)?s?\b/g,
  end: /\bend ?(sem(ester)?|term)s?\b/g,
  summer: /\bsummer\b/g,
  papers: /\b(pyqs?|papers?)\b/g,
  syllabus: /\bsyllab(us|i)\b/g,
  notes: /\b(notes?|slides?|ppts?)\b/g,
  books: /\b(text ?)?books?\b/g,
  practice: /\b(assignments?|tutorials?|practice|problems?)\b/g,
  lab: /\blabs?\b/g,
};
const SEMESTER = / sem(?:ester)? ?([1-8]) | ([1-8])(?:st|nd|rd|th) sem(?:ester)? /;
const SMALL_WORDS = ['and', 'of', 'for', 'the', 'in', 'with', 'to', 'a', 'an'];
const IGNORED_WORDS = new Set([
  ...SMALL_WORDS, 'start', 'menu', 'hi', 'hello', 'hey', 'thanks', 'ok', 'find', 'send', 'give', 'get', 'me', 'my', 'please', 'need', 'want', 'show', 'all', 'pdf', 'pdfs', 'file', 'files',
  'material', 'materials', 'question', 'questions', 'previous', 'year', 'sem', 'semester', 'subject', 'topic', 'topics', 'wise', 'nsut', 'ecam',
]);
/** Names students use that the catalog does not. */
const OTHER_NAMES = { EAEPC401: 'aiml', EAEPC403: 'emft field theory', EAEPC404: 'mpmc coa' };

const words = (text) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Short, and stable when the daily sync renumbers the catalog, so old buttons keep working. */
const keyOf = (text) => createHash('sha1').update(text).digest('hex').slice(0, 10);

/** "Signals and Systems" gives ss, sas and sns. Words already in capitals, such as ML, stay whole. */
function shortForms(name) {
  const parts = name.split(' ').filter(Boolean);
  const initials = (list) => list.map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w[0])).join('');
  return [parts, parts.filter((w) => !SMALL_WORDS.includes(w.toLowerCase())), parts.map((w) => (w === 'and' ? 'n' : w))].map(initials).join(' ');
}

function groupOf(doc) {
  if (/\/(Textbooks|\d+_Sedra_and_Smith_Solutions)/.test(doc.relative_path)) return 'books';
  if (doc.category !== 'downloaded_pyqs') return GROUP_OF_CATEGORY[doc.category] ?? 'practice';
  return doc.sub_category.startsWith('Mid') ? 'mid' : doc.sub_category.startsWith('End') ? 'end' : 'summer';
}

const newestFirst = (a, b) => b.year.localeCompare(a.year) || a.title.localeCompare(b.title, 'en', { numeric: true });

async function loadLibrary() {
  const read = async (name) => JSON.parse(await readFile(new URL(`../web/public/${name}`, import.meta.url), 'utf8'));
  const [catalog, gate] = await Promise.all([read('catalog.json'), read('gate_ece_catalog.json')]);

  const subjects = catalog.subjects.map((s) => {
    const files = catalog.documents.filter((d) => d.subject_id === s.id).map((d) => ({
      key: keyOf(d.relative_path), title: d.title, from: `${s.name} (${s.code})`, group: groupOf(d), code: s.code, semester: s.semester,
      // Outside the question papers, a year in a title is only the date of a scan.
      year: d.category === 'downloaded_pyqs' ? d.year : '', type: d.file_type, size: d.size_bytes, sizeText: d.size_formatted, url: d.preview_url, download: d.download_url, filename: d.filename,
    }));
    // The syllabus PDF says the same as the Markdown page, and phones can open it.
    const hasPdf = files.some((f) => f.group === 'syllabus' && f.type === 'PDF');
    return {
      key: keyOf(s.id), name: s.name, code: s.code, semester: s.semester, elective: s.kind === 'elective',
      words: words(`${s.name} ${s.code} ${shortForms(s.name)} ${OTHER_NAMES[s.code] ?? ''}`),
      files: files.filter((f) => !(hasPdf && f.group === 'syllabus' && f.type === 'MD')).sort(newestFirst),
    };
  });

  const examFile = (group) => (title, from, url, year = '') => ({
    key: keyOf(url), title, from, group, year, type: url.split('.').pop().toUpperCase(), size: 0, url, download: url, filename: url.split('/').pop(),
  });
  const gateFile = examFile('gate');
  const papers = GATE_PAPERS.map((p) => ({
    year: p.year,
    files: [
      gateFile(`GATE EC ${p.year} question paper`, p.keyUrl ? 'Official paper' : `Official paper. ${p.keyNote}.`, p.paperUrl, String(p.year)),
      ...(p.keyUrl ? [gateFile(`GATE EC ${p.year} answer key`, 'Official key', p.keyUrl, String(p.year))] : []),
      ...(p.printUrl ? [gateFile(`GATE EC ${p.year} print version`, 'Same questions, few pages', p.printUrl, String(p.year))] : []),
    ],
  }));
  const topics = gate.subjects.flatMap((s) => s.topics.map((t) => ({
    key: keyOf(`${s.slug}/${t.slug}`), subject: s.slug, title: t.title, count: t.questionCount,
    files: [['questions', t.pdfQuesUrl], ['solutions', t.pdfAnsUrl]].filter(([, url]) => url)
      .map(([part, url]) => gateFile(`GATE ${t.title}: ${part}`, `GATE EC, ${s.name}`, `${CDN}/web/public${url}`)),
  })));
  const formulas = gate.handbooks.map((h) => gateFile(h.title, 'GATE guides and formula sheets', `${CDN}/web/public${h.url}`));

  const isro = ISRO_PAPERS.map((g) => g.papers.flatMap((p) => [
    { ...examFile('isro')(`${p.title}, ${g.branch}`, `${g.title}. ${p.answers}.`, p.paperUrl, String(p.year)), aliases: g.aliases },
    ...(p.keyUrl ? [{ ...examFile('isro')(`${p.title}, ${g.branch}: answer key`, g.title, p.keyUrl, String(p.year)), aliases: g.aliases }] : []),
    ...(p.printUrl ? [{ ...examFile('isro')(`${p.title}, ${g.branch}: print version`, `${g.title}. English only.`, p.printUrl, String(p.year)), aliases: g.aliases }] : []),
  ]));

  const files = [...subjects.flatMap((s) => s.files.map((f) => ({ ...f, subjectWords: s.words }))), ...[...papers, ...topics].flatMap((x) => x.files), ...formulas, ...isro.flat()]
    .map((f) => ({ subjectWords: [], ...f, words: words(`${f.title} ${f.filename} ${f.year} ${f.group === 'gate' || f.group === 'isro' ? f.from : ''} ${f.aliases ?? ''}`) }));
  return {
    subjects, topics, formulas, isro, files,
    gateSubjects: gate.subjects,
    /** What a button sends, by the data it carries. */
    deliveries: new Map([
      ...files.map((f) => [`d:${f.key}`, [f]]),
      ...papers.map((p) => [`y:${p.year}`, p.files]),
      ...topics.map((t) => [`b:${t.key}`, t.files]),
    ]),
  };
}
let library;

// ---- Messages ----

const button = (text, target) => (target.startsWith('https:') ? { text, url: target } : { text, callback_data: target });
const MENU = button('Menu', 'm');

function rows(buttons, width = 1) {
  const out = [];
  for (let i = 0; i < buttons.length; i += width) out.push(buttons.slice(i, i + width));
  return out;
}

const view = (text, keyboard) => ({
  text, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: keyboard.filter((row) => row.length > 0) },
});

const semesterButtons = (lib, target) =>
  rows([...new Set(lib.subjects.map((s) => s.semester))].filter((n) => n > 0).sort().map((n) => button(`Semester ${n}`, target(n))), 3);

const subjectButtons = (subjects) => rows(subjects.map((s) => button(s.elective ? `${s.name} (elective)` : s.name, `u:${s.key}`)));

/** One page of files. The names are in the text because phones cut long buttons short. */
function fileList(heading, files, pageText, target, extra = []) {
  const pages = Math.ceil(files.length / PAGE_SIZE);
  const page = Math.max(0, Number(pageText) || 0);
  const first = page * PAGE_SIZE;
  const shown = files.slice(first, first + PAGE_SIZE);
  if (shown.length === 0) return null;
  const lines = shown.map((f, i) => {
    const code = f.code && !f.title.includes(f.code) ? f.code : '';
    const details = [code, ...(f.type === 'MD' ? ['web page'] : [f.type !== 'PDF' && f.type, f.sizeText])].filter(Boolean).join(', ');
    return `${first + i + 1}. ${escapeHtml(f.title)}${details && ` (${escapeHtml(details)})`}`;
  });
  const count = `${files.length} ${files.length === 1 ? 'file' : 'files'}${pages > 1 ? `, page ${page + 1} of ${pages}` : ''}`;
  return view(`${heading}\n${count}\n\n${lines.join('\n')}\n\nTap a number to get the file.`, [
    ...rows(shown.map((f, i) => button(String(first + i + 1), `d:${f.key}`)), 5),
    [page > 0 && button('Previous', target(page - 1)), page + 1 < pages && button('Next', target(page + 1))].filter(Boolean),
    [...extra, MENU],
  ]);
}

/** Views by the first letter of a button's data. Each returns null when what it shows no longer exists. */
const VIEWS = {
  __proto__: null,

  m(lib) {
    const programme = lib.subjects.find((s) => s.semester === 0);
    return view(
      '<b>NSUT ECAM study material</b>\nChoose below, or type what you need. For example:\n\n<code>control systems end sem</code>\n<code>dsp syllabus</code>\n<code>gate 2024</code>',
      [
        ...semesterButtons(lib, (n) => `s:${n}`),
        [button('GATE papers by year', 'y')],
        [button('GATE questions by topic', 't')],
        [button('GATE guides and formula sheets', 'f')],
        [button('ISRO papers', 'i')],
        programme ? [button('Curriculum and rules', `u:${programme.key}`)] : [],
        [button('Open the website', SITE)],
      ]
    );
  },

  h: () => view(
    `<b>How to use this bot</b>\nType a subject, its short form or its code, and what you want:\n\n<code>dsp notes</code>\n<code>EAEPC404 end sem 2026</code>\n\nOr use a command:\n\n${
      COMMANDS.map(([name, text]) => `/${name}: ${escapeHtml(text)}`).join('\n')}`,
    [[MENU]]
  ),

  s(lib, semester) {
    const subjects = lib.subjects.filter((s) => s.semester === Number(semester));
    if (subjects.length === 0) return view(`There is no material for semester ${Number(semester)} yet. You can add some on the website's Upload page.`, [[button('Open the website', SITE), MENU]]);
    return view(`<b>Semester ${Number(semester)}</b>\nChoose a subject.`, [...subjectButtons(subjects), [MENU]]);
  },

  /** query: set when a search led here, because it may have found more. note: an extra line above the choices. */
  u(lib, key, query, note = 'What do you need?') {
    const subject = lib.subjects.find((s) => s.key === key);
    if (!subject) return null;
    const groups = Object.keys(GROUPS).map((id) => [id, subject.files.filter((f) => f.group === id).length]).filter(([, count]) => count > 0);
    return view(`<b>${escapeHtml(subject.name)}</b> (${subject.code})\n${note}`, [
      ...rows(groups.map(([id, count]) => button(`${GROUPS[id]} (${count})`, `c:${key}:${id}:0`))),
      query ? [button('Search everything instead', `q:0:${query}`)] : [],
      [...(subject.semester ? [button(`Semester ${subject.semester}`, `s:${subject.semester}`)] : []), MENU],
    ]);
  },

  c(lib, key, group, page) {
    const subject = lib.subjects.find((s) => s.key === key);
    if (!subject || !Object.hasOwn(GROUPS, group)) return null;
    return fileList(`<b>${escapeHtml(subject.name)}</b>: ${GROUPS[group].toLowerCase()}`, subject.files.filter((f) => f.group === group), page,
      (n) => `c:${key}:${group}:${n}`, [button('Back to subject', `u:${key}`)]);
  },

  y: () => view('<b>GATE EC papers</b>\nOfficial papers from the IITs and IISc. Choose a year to get the paper and its key.', [
    ...rows(GATE_PAPERS.map((p) => button(String(p.year), `y:${p.year}`)), 4),
    [button('Questions by topic', 't'), button('Guides and formulas', 'f')],
    [MENU],
  ]),

  t(lib, slug) {
    if (!slug) return view('<b>GATE questions by topic</b>\nChoose a subject.', [...rows(lib.gateSubjects.map((s) => button(s.name, `t:${s.slug}`)), 2), [MENU]]);
    const subject = lib.gateSubjects.find((s) => s.slug === slug);
    return subject && view(`<b>GATE: ${escapeHtml(subject.name)}</b>\nChoose a topic to get its questions and solutions.`, [
      ...rows(lib.topics.filter((t) => t.subject === slug).map((t) => button(`${t.title} (${t.count})`, `b:${t.key}`))),
      [button('All subjects', 't'), MENU],
    ]);
  },

  f: (lib, page) => fileList('<b>GATE guides and formula sheets</b>', lib.formulas, page, (n) => `f:${n}`),

  i(lib, group, page) {
    if (!group) return view('<b>ISRO papers</b>\nPublished by ISRO and its centres. Choose a post.', [...rows(ISRO_PAPERS.map((g, n) => button(g.title, `i:${n}:0`))), [MENU]]);
    const files = lib.isro[group];
    return files ? fileList(`<b>ISRO, ${ISRO_PAPERS[group].title}</b>`, files, page, (n) => `i:${group}:${n}`, [button('All posts', 'i')]) : null;
  },

  q(lib, page, text) {
    const query = parse(text ?? '');
    const { found, exact } = search(lib, query);
    const heading = `<b>${escapeHtml(text ?? '')}</b>${exact ? '' : '\nNo exact match. These are the closest.'}`;
    return fileList(heading, found, page, (n) => `q:${n}:${text}`)
      ?? view(`Nothing found for <b>${escapeHtml(text ?? '')}</b>. Try the subject's name or its code, such as EAEPC401.`, [[MENU]]);
  },
};

// ---- Search ----

/** "4th sem dsp mid sem 2025" becomes semester 4, mid-sem papers, and the words dsp and 2025. */
function parse(text) {
  let rest = ` ${text} `;
  const semester = Number(SEMESTER.exec(rest)?.slice(1).find(Boolean) ?? 0);
  rest = rest.replace(SEMESTER, ' ');
  let kinds = Object.keys(KIND_WORDS).filter((kind) => {
    const before = rest;
    rest = rest.replace(KIND_WORDS[kind], ' ');
    return rest !== before;
  });
  // Summer papers are mid-sem or end-sem papers too, so there these words only narrow the search.
  const summer = kinds.includes('summer') ? kinds.filter((kind) => kind === 'mid' || kind === 'end') : [];
  if (kinds.includes('gate')) kinds = ['gate'];
  else if (kinds.includes('isro')) kinds = ['isro'];
  else if (kinds.includes('summer')) kinds = ['summer'];
  else if (kinds.includes('papers')) kinds = kinds.flatMap((k) => (k !== 'papers' ? [k] : kinds.some((other) => PAPERS.includes(other)) ? [] : PAPERS));
  // "signals" should also find "signal"
  const tokens = [...words(rest), ...summer].filter((w) => !IGNORED_WORDS.has(w)).map((w) => (w.length > 3 ? w.replace(/s$/, '') : w));
  return { semester, kinds, tokens };
}

/** Whole words for "2" in "unit 2", starts of words for "ml", any part for longer ones. */
const matches = (list, token) => list.some((w) => w === token || (token.length > 1 && w.startsWith(token)) || (token.length > 2 && w.includes(token)));

function search(lib, { semester, kinds, tokens }) {
  const scored = lib.files
    .filter((f) => (kinds.length === 0 || kinds.includes(f.group)) && (!semester || f.semester === semester))
    .map((file) => {
      const points = tokens.map((t) => (matches(file.subjectWords, t) ? 2 : matches(file.words, t) ? 1 : 0));
      return { file, matched: points.filter(Boolean).length, score: points.reduce((a, b) => a + b, 0) };
    });
  const best = Math.max(0, ...scored.map((s) => s.matched));
  if (tokens.length > 0 && best === 0) return { found: [], exact: true };
  const found = scored.filter((s) => s.matched === best).sort((a, b) => b.score - a.score || newestFirst(a.file, b.file)).map((s) => s.file);
  return { found, exact: best === tokens.length };
}

/** Decides what a typed message gets: files to send, or a view. */
function answer(lib, text) {
  const query = words(text).join(' ').slice(0, QUERY_LENGTH).trim();
  const fixed = { __proto__: null, help: 'h', topics: 't', formulas: 'f' }[query];
  if (fixed) return { next: VIEWS[fixed](lib) };

  const { semester, kinds, tokens } = parse(query);
  if (kinds[0] === 'gate') {
    const year = tokens.find((t) => /^(19|20)\d\d$/.test(t));
    if (/\b(syllab(us|i)|guides?)\b/.test(query) && tokens.every((t) => t === year || t === 'guide')) return { next: VIEWS.f(lib) };
    const files = lib.deliveries.get(`y:${year}`);
    if (year) return files ? { files } : { next: VIEWS.y() };
    if (tokens.length === 0) return { next: query.includes('topic') ? VIEWS.t(lib) : VIEWS.y() };
  } else if (kinds[0] === 'isro' && tokens.length === 0) {
    return { next: VIEWS.i(lib) };
  } else if (tokens.length === 0) {
    if (kinds.length === 0) return { next: semester ? VIEWS.s(lib, semester) : VIEWS.m(lib) };
    if (!semester) return { next: view(`Which subject? Add its name or code, for example:\n<code>${query} control systems</code>\n\nOr choose a semester.`, [...semesterButtons(lib, (n) => `q:0:${query} sem ${n}`), [MENU]]) };
  } else {
    const subjects = lib.subjects.filter((s) => (!semester || s.semester === semester) && tokens.every((t) => matches(s.words, t)));
    if (kinds.length > 0) {
      if (subjects.length !== 1 || search(lib, { semester, kinds, tokens }).exact) return { next: VIEWS.q(lib, 0, query) };
      const tip = kinds.includes('books') ? ' The study syllabus lists recommended books with free links.' : '';
      return { next: VIEWS.u(lib, subjects[0].key, undefined, `Nothing of that kind here yet.${tip}`) };
    }
    if (subjects.length === 1) return { next: VIEWS.u(lib, subjects[0].key, query) };
    if (subjects.length > 1 && subjects.length <= 10) return { next: view(`<b>${escapeHtml(query)}</b>\nWhich subject?`, [...subjectButtons(subjects), [button('Search everything instead', `q:0:${query}`), MENU]]) };
  }
  return { next: VIEWS.q(lib, 0, query) };
}

// ---- Telegram ----

async function telegram(method, body) {
  const isForm = body instanceof FormData;
  const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: isForm ? {} : { 'Content-Type': 'application/json' },
    body: isForm ? body : JSON.stringify(body),
  });
  const reply = await res.json();
  // "Not modified" only means that someone tapped the same button twice.
  if (!reply.ok && !reply.description.includes('not modified')) console.error(`Telegram ${method}: ${reply.description}`);
  return reply;
}

async function upload(chat, file, caption) {
  const res = await fetch(file.download);
  if (!res.ok) return false;
  const form = new FormData();
  Object.entries({ chat_id: String(chat), ...caption }).forEach(([name, value]) => form.set(name, value));
  form.set('document', await res.blob(), file.filename);
  return (await telegram('sendDocument', form)).ok;
}

async function sendFile(chat, file) {
  const caption = { caption: `<b>${escapeHtml(file.title)}</b>\n${escapeHtml(file.from)}`, parse_mode: 'HTML' };
  // Textbooks stay links to the site, so the bot itself hands out no copies of them.
  if (file.group !== 'books' && file.type !== 'MD') {
    if (file.size <= (LINK_LIMIT[file.type] ?? -1)) {
      const [method, field] = file.type === 'PDF' ? ['sendDocument', 'document'] : ['sendPhoto', 'photo'];
      const sent = await telegram(method, { chat_id: chat, [field]: file.url, ...caption });
      if (sent.ok || sent.error_code === 403) return; // 403: the person blocked the bot
    }
    if (file.size <= UPLOAD_LIMIT && (await upload(chat, file, caption))) return;
  }
  const [reason, label, url] = file.type === 'MD' ? ['This one is a web page.', 'Read', file.url.replace(CDN, GITHUB)]
    : file.group === 'books' ? [`Textbooks open from the website (${file.sizeText}).`, 'Download', file.download]
      : [`Telegram could not take this file${file.sizeText ? ` (${file.sizeText})` : ''}.`, 'Download', file.download];
  await telegram('sendMessage', { chat_id: chat, ...view(`${caption.caption}\n${reason}`, [[button(label, url)]]) });
}

async function handle({ message, callback_query: tap }) {
  const chat = (message ?? tap?.message)?.chat;
  if (!chat) return;
  // In groups, answer commands only, not the conversation.
  if (message && chat.type !== 'private' && !message.text?.startsWith('/')) return;
  const lib = await (library ??= loadLibrary());

  if (message) {
    const { files, next } = answer(lib, (message.text ?? '').replace(/^\/(\w+)(@\w+)?/, '$1'));
    if (next) await telegram('sendMessage', { chat_id: chat.id, ...next });
    for (const file of files ?? []) await sendFile(chat.id, file);
    return;
  }

  const [action, ...args] = (tap.data ?? '').split(':');
  const files = lib.deliveries.get(tap.data);
  const next = files ? null : VIEWS[action]?.(lib, ...args);
  const notice = files ? { text: 'Getting the file' } : next ? {} : { text: 'This file has moved. Search for it again.', show_alert: true };
  await telegram('answerCallbackQuery', { callback_query_id: tap.id, ...notice });
  if (next) {
    const edited = await telegram('editMessageText', { chat_id: chat.id, message_id: tap.message.message_id, ...next });
    // Telegram refuses to edit very old messages.
    if (!edited.ok && !edited.description.includes('not modified')) await telegram('sendMessage', { chat_id: chat.id, ...next });
  }
  for (const file of files ?? []) await sendFile(chat.id, file);
}

/** Telegram repeats this in every request, which proves that the request is not from someone else. */
const webhookSecret = () => createHash('sha256').update(`webhook ${process.env.TELEGRAM_BOT_TOKEN}`).digest('hex');

export async function POST(request) {
  if (!process.env.TELEGRAM_BOT_TOKEN) return new Response('The bot is not switched on yet.', { status: 503 });
  const given = Buffer.from(request.headers.get('x-telegram-bot-api-secret-token') ?? '');
  const expected = Buffer.from(webhookSecret());
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return new Response('Forbidden', { status: 403 });
  try {
    await handle(await request.json());
  } catch (err) {
    console.error('Telegram update failed:', err.message);
  }
  // Always 200: Telegram sends an update again after an error, and the person would get everything twice.
  return new Response('ok');
}

/** Switches the bot on. Opening it again only repeats the same settings. */
export async function GET() {
  if (!process.env.TELEGRAM_BOT_TOKEN) return Response.json({ on: false, error: 'TELEGRAM_BOT_TOKEN is not set.' }, { status: 503 });
  try {
    const lib = await (library ??= loadLibrary());
    const replies = await Promise.all([
      telegram('setWebhook', { url: `${SITE}/api/telegram`, secret_token: webhookSecret(), allowed_updates: ['message', 'callback_query'] }),
      telegram('setMyCommands', { commands: COMMANDS.map(([command, description]) => ({ command, description })) }),
      telegram('setMyDescription', { description: 'Question papers, notes and syllabi for NSUT ECAM, and official GATE EC papers. Press Start, or type what you need, for example: control systems end sem.\n\nMade by students. Not an official NSUT service.' }),
      telegram('setMyShortDescription', { short_description: 'NSUT ECAM papers, notes and syllabi, and GATE EC papers. Made by students, not official.' }),
    ]);
    const failed = replies.find((r) => !r.ok);
    return Response.json({ on: !failed, files: lib.files.length, error: failed?.description }, { status: failed ? 502 : 200 });
  } catch (err) {
    console.error('Telegram setup failed:', err.message);
    return Response.json({ on: false, error: 'The bot could not be switched on. Check the function log.' }, { status: 502 });
  }
}
