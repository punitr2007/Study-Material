// Shared by the GATE page and the Telegram bot (api/telegram.mjs).

const BASE = 'https://cdn.jsdelivr.net/gh/punitr2007/Study-Material@main/GATE_ECE_Previous_Year_Papers';

const FIRST = 2007;
const LAST = 2026;
const SEPARATE_KEY_FROM = 2021;
// Years in gate_official_questions.json. fetch_gate_papers.py adds new years here and to LAST.
const SOLVABLE = [2022, 2023, 2024, 2025, 2026];
// Years with a print version, made by make_compact_papers.py.
const PRINTABLE = [2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const NO_KEY = [2007, 2008, 2009, 2010, 2011, 2013];

/**
 * keyUrl is set only when the key is its own PDF; otherwise keyNote says where to look.
 * printUrl: two columns on few pages, made for printing.
 * solvable: its questions are in gate_official_questions.json.
 * @typedef {{ year: number, paperUrl: string, keyUrl?: string, keyNote: string, printUrl?: string, solvable: boolean }} GatePaper
 */

/**
 * Official GATE EC papers, newest first. The files live in GATE_ECE_Previous_Year_Papers/.
 * @type {GatePaper[]}
 */
export const GATE_PAPERS = Array.from({ length: LAST - FIRST + 1 }, (_, i) => {
  const year = LAST - i;
  const file = (/** @type {string} */ kind) => `${BASE}/${year}/GATE_EC_${year}_${kind}.pdf`;
  const solvable = SOLVABLE.includes(year);
  const printUrl = PRINTABLE.includes(year) ? file('Compact') : undefined;
  if (year >= SEPARATE_KEY_FROM) return { year, solvable, printUrl, paperUrl: file('Question_Paper'), keyUrl: file('Answer_Key'), keyNote: 'Official key' };
  return { year, solvable, printUrl, paperUrl: file('Question_Paper'), keyNote: NO_KEY.includes(year) ? 'No official key published' : 'Official key inside the paper' };
});
