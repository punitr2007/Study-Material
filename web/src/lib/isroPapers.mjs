// Shared by the GATE page and the Telegram bot (api/telegram.mjs).

const BASE = 'https://cdn.jsdelivr.net/gh/punitr2007/Study-Material@main/ISRO_Previous_Year_Papers';

const SC = 'Scientist/Engineer SC';
const TA = 'Technical Assistant';
const SA = 'Scientific Assistant';

// Papers with a print version (two columns, English only), made by make_compact_papers.py.
const PRINTABLE = [
  'ICRB_2023_SC_Electronics', 'ICRB_2025_SC_Electronics', 'ICRB_2023_SC_Computer_Science', 'ICRB_2025_SC_Computer_Science',
  'SHAR_2022_TA_ECE', 'SHAR_2022_TA_Electronics_Instrumentation', 'SHAR_2024_TA_ECE',
  'SHAR_2022_TA_CSE', 'SHAR_2022_Scientific_Assistant_Computer_Science', 'SHAR_2024_Scientific_Assistant_Computer_Science',
];

/**
 * @param {string} folder
 * @param {[year: number, centre: string, post: string, file: string, more?: { detail?: string, key?: string, marked?: boolean, quiz?: string }][]} papers
 */
const list = (folder, papers) => papers.map(([year, centre, post, file, { detail, key, marked, quiz } = {}]) => ({
  year,
  title: `${centre} ${year}: ${post}${detail ? ` (${detail})` : ''}`,
  paperUrl: `${BASE}/${folder}/${file}.pdf`,
  keyUrl: key && `${BASE}/${folder}/${key}.pdf`,
  printUrl: PRINTABLE.includes(file) ? `${BASE}/${folder}/${file}_Compact.pdf` : undefined,
  /** Paper in isro_questions.json, when its questions can be solved one by one. */
  quizId: quiz,
  answers: key ? 'Final answer key' : marked ? 'Correct answers are marked in the paper' : 'Questions only',
}));

/**
 * Papers published by ISRO and its centres, newest first. Two centres used one paper for two posts: it is listed once. The files and their sources are in ISRO_Previous_Year_Papers/.
 * aliases: words students type that the titles do not have.
 */
export const ISRO_PAPERS = [
  {
    title: 'Scientist/Engineer: Electronics',
    branch: 'Electronics',
    aliases: 'ece ec',
    papers: list('Scientist_Engineer_SC/Electronics', [
      [2025, 'ISRO central', SC, 'ICRB_2025_SC_Electronics', { key: 'ICRB_2025_SC_Electronics_Answer_Key_Revised', quiz: 'icrb-2025-electronics' }],
      [2024, 'VSSC', SC, 'VSSC_2024_SC_Microelectronics_VLSI', { detail: 'M.Tech level, VLSI' }],
      [2024, 'VSSC', SC, 'VSSC_2024_SC_Microwave_Radar', { detail: 'M.Tech level, microwave and radar' }],
      [2024, 'VSSC', SC, 'VSSC_2024_SC_Control_Guidance', { detail: 'M.Tech level, control and guidance' }],
      [2023, 'ISRO central', SC, 'ICRB_2023_SC_Electronics'],
      [2020, 'SAC', SC, 'SAC_2020_SC_Electronics'],
    ]),
  },
  {
    title: 'Technical Assistant: Electronics',
    branch: 'Electronics',
    aliases: 'ece ec',
    papers: list('Technical_Assistant/Electronics', [
      [2026, 'LPSC', TA, 'LPSC_2026_TA_Electronics'],
      [2025, 'PRL', TA, 'PRL_2025_TA_Electronics'],
      [2024, 'SHAR', TA, 'SHAR_2024_TA_ECE', { marked: true, quiz: 'shar-2024-ece' }],
      [2024, 'VSSC', TA, 'VSSC_2024_TA_Electronics'],
      [2022, 'SHAR', TA, 'SHAR_2022_TA_ECE', { marked: true, quiz: 'shar-2022-ece' }],
      [2022, 'SHAR', TA, 'SHAR_2022_TA_Electronics_Instrumentation', { detail: 'instrumentation', marked: true, quiz: 'shar-2022-instrumentation' }],
      [2021, 'VSSC', TA, 'VSSC_2021_TA_Electronics'],
      [2020, 'LPSC', TA, 'LPSC_2020_TA_Electronics'],
      [2020, 'NESAC', TA, 'NESAC_TA_Electronics_Set_A'],
      [2020, 'SAC', TA, 'SAC_2020_TA_Electronics'],
      [2019, 'VSSC', TA, 'VSSC_2019_TA_Electronics'],
      [2017, 'SAC', TA, 'SAC_2017_TA_Electronics'],
      [2017, 'SHAR', TA, 'SHAR_2017_TA_ECE'],
      [2016, 'LPSC', TA, 'LPSC_2016_TA_Electronics'],
      [2016, 'SAC', TA, 'SAC_2016_TA_Electronics'],
      [2015, 'VSSC', TA, 'VSSC_2015_TA_Electronics_Communication'],
    ]),
  },
  {
    title: 'Scientist/Engineer: Computer Science',
    branch: 'Computer Science',
    aliases: 'cse cs it',
    papers: list('Scientist_Engineer_SC/Computer_Science', [
      [2025, 'ISRO central', SC, 'ICRB_2025_SC_Computer_Science', { key: 'ICRB_2025_SC_Computer_Science_Answer_Key_Revised', quiz: 'icrb-2025-cs' }],
      [2023, 'ISRO central', SC, 'ICRB_2023_SC_Computer_Science'],
      [2023, 'SAC', SC, 'SAC_2023_SC_Computer_Science'],
      [2020, 'SAC', SC, 'SAC_2020_SC_Computer_Science'],
    ]),
  },
  {
    title: 'Technical Assistant: Computer Science',
    branch: 'Computer Science',
    aliases: 'cse cs it',
    papers: list('Technical_Assistant/Computer_Science', [
      [2025, 'PRL', TA, 'PRL_2025_TA_CS_IT'],
      [2024, 'SHAR', SA, 'SHAR_2024_Scientific_Assistant_Computer_Science', { marked: true, quiz: 'shar-2024-cs' }],
      [2024, 'VSSC', TA, 'VSSC_2024_TA_Computer_Science'],
      [2022, 'SHAR', TA, 'SHAR_2022_TA_CSE', { marked: true, quiz: 'shar-2022-cse' }],
      [2022, 'SHAR', SA, 'SHAR_2022_Scientific_Assistant_Computer_Science', { marked: true, quiz: 'shar-2022-cs' }],
      [2021, 'VSSC', TA, 'VSSC_2021_TA_Computer_Science'],
      [2019, 'VSSC', TA, 'VSSC_2019_TA_Computer_Science'],
      [2018, 'PRL', SA, 'PRL_2018_Scientific_Assistant_CS_IT'],
      [2018, 'VSSC', TA, 'VSSC_2018_TA_Computer_Science'],
      [2017, 'SAC', TA, 'SAC_2017_TA_Computer'],
      [2016, 'SHAR', TA, 'SHAR_2016_TA_CSE'],
      [2016, 'SAC', TA, 'SAC_2016_TA_Computer'],
      [2016, 'SAC', SA, 'SAC_2016_Scientific_Assistant_CS_IT'],
    ]),
  },
];
