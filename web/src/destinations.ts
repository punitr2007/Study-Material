import { BarChart3, BookMarked, FileQuestion, FolderOpen, GraduationCap, HardDrive, Lightbulb, Upload, Zap, type LucideIcon } from 'lucide-react';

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
  | 'analytics'
  | 'exam-questions'
  | 'upload';

export interface Destination {
  view: ActiveNavView;
  label: string;
  note: string;
  group: 'study' | 'tools';
  /** The section's colour, see the --h tokens in index.css */
  hue: number;
  Icon: LucideIcon;
}

export const DESTINATIONS: Destination[] = [
  { view: 'materials', label: 'Materials', note: 'Past papers, notes, books and lab manuals by subject', group: 'study', hue: 38, Icon: FolderOpen },
  { view: 'exam-questions', label: 'Questions', note: 'Mid-sem and end-sem papers, question by question', group: 'study', hue: 268, Icon: FileQuestion },
  { view: 'gate-ece', label: 'GATE', note: '2,028 past questions with solutions, booklets, and ISRO papers', group: 'study', hue: 212, Icon: Zap },
  { view: 'quizzes', label: 'NPTEL', note: '500 soft-skills questions and notes for 48 lectures', group: 'study', hue: 188, Icon: GraduationCap },
  { view: 'practice', label: 'Problem sets', note: 'Sedra and Smith, Axler, Stanford, MIT and Texas A&M', group: 'study', hue: 20, Icon: BookMarked },
  { view: 'solutions', label: 'Solutions', note: 'AI-written worked solutions to past exam questions', group: 'study', hue: 328, Icon: Lightbulb },
  { view: 'drive', label: 'Drive', note: 'Search the shared NSUT Google Drive, semesters 1 to 8', group: 'tools', hue: 145, Icon: HardDrive },
  { view: 'analytics', label: 'Analytics', note: 'Core topics and question types, semester and GATE', group: 'tools', hue: 52, Icon: BarChart3 },
  { view: 'upload', label: 'Upload', note: 'Share a paper or notes for any semester', group: 'tools', hue: 100, Icon: Upload },
];

const VIEWS = new Set<string>(['home', 'study-hub', 'tools-hub', ...DESTINATIONS.map((d) => d.view)]);

/** The open view lives in the URL hash (#/gate-ece), so Back, reload and shared links work. */
export function viewFromHash(): ActiveNavView {
  const view = window.location.hash.replace(/^#\/?/, '');
  return VIEWS.has(view) ? (view as ActiveNavView) : 'home';
}

export const viewHue = (view: ActiveNavView) => DESTINATIONS.find((d) => d.view === view)?.hue ?? 205;
