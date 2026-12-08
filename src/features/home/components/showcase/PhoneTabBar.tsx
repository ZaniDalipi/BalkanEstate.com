import React from 'react';
import { useTranslation } from 'react-i18next';

const TABS = [
  { key: 'nav:home', fallback: 'Home', icon: 'M3 12l9-8 9 8M5 11v8a1 1 0 001 1h3v-4h6v4h3a1 1 0 001-1v-8' },
  { key: 'nav:pageTitles.search', fallback: 'Search', icon: 'M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z' },
  { key: 'nav:saved', fallback: 'Saved', icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z' },
  { key: 'nav:inbox', fallback: 'Inbox', icon: 'M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
  { key: 'nav:profile', fallback: 'Profile', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
] as const;

/** The app's bottom tab bar, Home selected. Decorative: the phone is a picture of the app. */
export const PhoneTabBar: React.FC = () => {
  const { t } = useTranslation(['nav']);
  return (
    <div aria-hidden="true" className="flex items-center justify-around border-t border-slate-100 bg-white px-1 pb-3 pt-1.5">
      {TABS.map((tab, i) => (
        <span key={tab.key} className="flex flex-col items-center gap-0.5">
          <svg className={`h-3.5 w-3.5 ${i === 0 ? 'text-primary' : 'text-slate-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={tab.icon} /></svg>
          <span className={`text-[6px] ${i === 0 ? 'font-semibold text-primary' : 'text-slate-400'}`}>{t(tab.key, tab.fallback)}</span>
        </span>
      ))}
    </div>
  );
};
