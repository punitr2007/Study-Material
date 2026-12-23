export type ActiveNavView =
  | 'home'
  | 'study-hub'
  | 'materials'
  | 'practice'
  | 'solutions'
  | 'quizzes'
  | 'gate-ece'
  | 'tools-hub'
  | 'drive'
  | 'analytics';

export interface Destination {
  view: ActiveNavView;
  label: string;
  note: string;
  group: 'study' | 'tools';
}

export const DESTINATIONS: Destination[] = [
  { view: 'materials', label: 'Materials', note: 'Past papers, notes, books and lab manuals by subject', group: 'study' },
  { view: 'gate-ece', label: 'GATE', note: '2,028 past questions with solutions, booklets and formula sheets', group: 'study' },
  { view: 'quizzes', label: 'NPTEL', note: '500 soft-skills questions and notes for 48 lectures', group: 'study' },
  { view: 'practice', label: 'Problem sets', note: 'Sedra and Smith, Axler, Stanford, MIT and Texas A&M', group: 'study' },
  { view: 'solutions', label: 'Solutions', note: 'AI-written worked solutions to past exam questions', group: 'study' },
  { view: 'drive', label: 'Drive', note: 'Search the shared NSUT Google Drive, semesters 1 to 8', group: 'tools' },
  { view: 'analytics', label: 'Analytics', note: 'Which units and topics the exams repeat', group: 'tools' },
];

const VIEWS = new Set<string>(['home', 'study-hub', 'tools-hub', ...DESTINATIONS.map((d) => d.view)]);

/** The open view lives in the URL hash (#/gate-ece), so Back, reload and shared links work. */
export function viewFromHash(): ActiveNavView {
  const view = window.location.hash.replace(/^#\/?/, '');
  return VIEWS.has(view) ? (view as ActiveNavView) : 'home';
}
