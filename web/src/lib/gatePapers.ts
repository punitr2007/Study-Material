const BASE = 'https://cdn.jsdelivr.net/gh/punitr2007/Study-Material@main/GATE_ECE_Previous_Year_Papers';

export interface GatePaper {
  year: number;
  paperUrl: string;
  /** Only when the key is its own PDF; otherwise `keyNote` says where to look. */
  keyUrl?: string;
  keyNote: string;
}

const FIRST = 2007;
const LAST = 2026;
const SEPARATE_KEY_FROM = 2021;
const NO_KEY = [2007, 2008, 2009, 2010, 2011, 2013];

/** Official GATE EC papers, newest first. The files live in GATE_ECE_Previous_Year_Papers/. */
export const GATE_PAPERS: GatePaper[] = Array.from({ length: LAST - FIRST + 1 }, (_, i) => {
  const year = LAST - i;
  const file = (kind: string) => `${BASE}/${year}/GATE_EC_${year}_${kind}.pdf`;
  if (year >= SEPARATE_KEY_FROM) return { year, paperUrl: file('Question_Paper'), keyUrl: file('Answer_Key'), keyNote: 'Official key' };
  return { year, paperUrl: file('Question_Paper'), keyNote: NO_KEY.includes(year) ? 'No official key published' : 'Official key inside the paper' };
});
