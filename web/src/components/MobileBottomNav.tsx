import React from 'react';
import { BookOpen, GraduationCap, Home, Wrench, Zap } from 'lucide-react';
import { DESTINATIONS, type ActiveNavView } from '../destinations';

const ITEMS: { view: ActiveNavView; label: string; Icon: typeof Home }[] = [
  { view: 'home', label: 'Home', Icon: Home },
  { view: 'study-hub', label: 'Study', Icon: BookOpen },
  { view: 'gate-ece', label: 'GATE', Icon: Zap },
  { view: 'quizzes', label: 'NPTEL', Icon: GraduationCap },
  { view: 'tools-hub', label: 'Tools', Icon: Wrench },
];

export const MobileBottomNav: React.FC<{ activeView: ActiveNavView }> = ({ activeView }) => {
  const group = DESTINATIONS.find((d) => d.view === activeView)?.group;
  const activeItem = ITEMS.some((i) => i.view === activeView) ? activeView : `${group}-hub`;

  return (
    <nav className="bottom-nav" aria-label="Sections">
      {ITEMS.map(({ view, label, Icon }) => (
        <a key={view} href={`#/${view}`} aria-current={activeItem === view ? 'page' : undefined}>
          <Icon size={20} aria-hidden="true" />
          <span>{label}</span>
        </a>
      ))}
    </nav>
  );
};
