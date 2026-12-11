// Bottom navigation bar — shown on all main app screens.

import { Home, Briefcase, GitCompare, Trophy, UserRound, Tv, DollarSign } from 'lucide-react';
import { useApp } from '../state/AppContext';
import type { Screen } from '../types';
import { Logo, Wordmark } from './Logo';

export function BottomNav() {
  const { screen, navigate } = useApp();
  const items: { key: Screen; label: string; icon: typeof Home }[] = [
    { key: 'landing', label: 'Home', icon: Home },
    { key: 'league-home', label: 'League', icon: Trophy },
    { key: 'compare', label: 'Compare', icon: GitCompare },
    { key: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { key: 'profile', label: 'Profile', icon: UserRound },
    { key: 'stream', label: 'Stream', icon: Tv },
    { key: 'feature-store', label: 'Store', icon: DollarSign },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-ink-200/70 dark:border-ink-800 bg-white/90 dark:bg-ink-950/90 backdrop-blur-lg safe-bottom">
      <div className="mx-auto max-w-md px-2 h-16 flex items-stretch">
        {items.map((it) => {
          const active = screen === it.key
            || (it.key === 'league-home' && (screen === 'all-leagues' || screen === 'club-detail' || screen === 'player-profile'))
            || (it.key === 'landing' && screen === 'splash');
          const Icon = it.icon;
          return (
            <button
              key={it.key}
              onClick={() => navigate(it.key)}
              className="tap tap-scale flex-1 flex flex-col items-center justify-center relative"
              aria-label={it.label}
              aria-current={active ? 'page' : undefined}
            >
              {active && <span className="absolute -top-px h-0.5 w-8 rounded-full bg-primary-500" />}
              <Icon size={22} className={active ? 'text-primary-500' : 'text-ink-400'} />
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function FooterNav() {
  const { navigate } = useApp();
  return (
    <footer className="mt-8 border-t border-ink-200/70 dark:border-ink-800 pt-6 pb-24 px-5">
      <div className="flex items-center gap-2 mb-4">
        <button onClick={() => navigate('landing')} className="tap tap-scale flex items-center gap-2" aria-label="Go to home">
          <Logo size={26} showWord={false} />
          <Wordmark className="text-sm" />
        </button>
      </div>
      <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <button className="tap text-ink-500 hover:text-primary-600 dark:text-ink-400 dark:hover:text-primary-400" onClick={() => navigate('landing')}>Home</button>
        <button className="tap text-ink-500 hover:text-primary-600 dark:text-ink-400 dark:hover:text-primary-400" onClick={() => navigate('about')}>About</button>
        <button className="tap text-ink-500 hover:text-primary-600 dark:text-ink-400 dark:hover:text-primary-400" onClick={() => navigate('how-to-use')}>How to Use</button>
        <button className="tap text-ink-500 hover:text-primary-600 dark:text-ink-400 dark:hover:text-primary-400" onClick={() => navigate('disclaimer')}>Disclaimer</button>
        <button className="tap text-ink-500 hover:text-primary-600 dark:text-ink-400 dark:hover:text-primary-400" onClick={() => navigate('league-home')}>League</button>
        <button className="tap text-ink-500 hover:text-primary-600 dark:text-ink-400 dark:hover:text-primary-400" onClick={() => navigate('portfolio')}>Portfolio</button>
        <button className="tap text-ink-500 hover:text-primary-600 dark:text-ink-400 dark:hover:text-primary-400" onClick={() => navigate('compare')}>Compare</button>
      </nav>
      <p className="mt-4 text-xs text-ink-400">© {new Date().getFullYear()} futfex. Not real securities. For entertainment only.</p>
      <p className="mt-2 text-xs text-ink-400">Futfex is a free-to-play game using virtual currency. It is not affiliated with, endorsed by, or connected to any league or club.</p>
    </footer>
  );
}
