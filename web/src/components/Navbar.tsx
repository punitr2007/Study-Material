import React, { useState } from 'react';
import { Menu, Moon, RefreshCw, Sun, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { hueStyle } from '../lib/hues';
import { DESTINATIONS, viewHue, type ActiveNavView } from '../destinations';
import { Modal } from './Modal';

const REPO_URL = 'https://github.com/punitr2007/Study-Material';

interface NavbarProps {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  activeView: ActiveNavView;
  onOpenSyncModal: () => void;
  onOpenAuthModal: () => void;
  isRefreshing: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ theme, toggleTheme, activeView, onOpenSyncModal, onOpenAuthModal, isRefreshing }) => {
  const { user, syncState } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const syncing = isRefreshing || syncState === 'syncing';
  const themeLabel = theme === 'dark' ? 'Use light theme' : 'Use dark theme';
  const accountLabel = user ? user.displayName?.split(' ')[0] || 'Account' : 'Sign in';

  const links = [{ view: 'home' as ActiveNavView, label: 'Home' }, ...DESTINATIONS].map((d) => (
    <a key={d.view} className="hue" style={hueStyle(viewHue(d.view))} href={`#/${d.view}`} aria-current={activeView === d.view ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
      {d.label}
    </a>
  ));

  const fromMenu = (action: () => void) => () => {
    setMenuOpen(false);
    action();
  };

  return (
    <header className="topbar">
      <a className="topbar-brand" href="#/home">NSUT Hub</a>
      <nav className="topbar-links" aria-label="Main">{links}</nav>
      <div className="topbar-actions">
        <button type="button" className="btn-icon topbar-wide" onClick={onOpenSyncModal} aria-label="Refresh files" title="Refresh files">
          <RefreshCw size={17} className={syncing ? 'spin-animation' : ''} />
        </button>
        <button type="button" className="btn-icon topbar-wide" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel}>
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <button type="button" className="btn-quiet" onClick={onOpenAuthModal}>
          {user?.photoURL ? <img className="avatar" src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : <UserIcon size={16} />}
          <span>{accountLabel}</span>
        </button>
        <button type="button" className="btn-icon topbar-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu">
          <Menu size={20} />
        </button>
      </div>

      {menuOpen && (
        <Modal label="Menu" className="menu-sheet" onClose={() => setMenuOpen(false)}>
          <header className="qz-sheet-head">
            <h2>NSUT Hub</h2>
            <button type="button" className="btn-icon" onClick={() => setMenuOpen(false)} aria-label="Close menu">
              <X size={20} />
            </button>
          </header>
          <nav aria-label="All sections">{links}</nav>
          <div className="menu-sheet-actions">
            <button type="button" onClick={fromMenu(onOpenSyncModal)}>Refresh files</button>
            <button type="button" onClick={toggleTheme}>{themeLabel}</button>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">GitHub repository</a>
          </div>
        </Modal>
      )}
    </header>
  );
};
