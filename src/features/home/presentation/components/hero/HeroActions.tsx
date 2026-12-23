import React from 'react';
import { useTranslation } from 'react-i18next';

const lift = (e: React.MouseEvent<HTMLButtonElement>, up: boolean, shadow: string) => {
  e.currentTarget.style.transform = up ? 'translateY(-1px)' : 'translateY(0)';
  e.currentTarget.style.boxShadow = shadow;
};

const GLASS = { background: 'rgba(255,255,255,0.7)', border: 'rgba(226,232,240,0.7)' };
const GLASS_HOVER = { background: 'rgba(255,255,255,0.95)', border: 'rgba(203,213,225,0.8)' };

/** Buy (dark) and Rent / List (glass) buttons under the search box. */
const HeroActions: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const { t } = useTranslation(['home', 'search']);
  const secondary = [
    { label: t('home:hero.ctaRent'), path: '/rent' },
    { label: t('home:hero.ctaSell'), path: '/create-listing' },
  ];
  return (
    <div className="mt-5 sm:mt-6 landscape:mt-4 flex flex-wrap justify-center gap-2 sm:gap-3 hero-fade-up" style={{ animationDelay: '0.24s' }}>
      <button
        onClick={() => onNavigate('/search')}
        style={{
          padding: '10px 24px', borderRadius: '14px', fontSize: '13px', fontWeight: 600, color: '#fff',
          background: 'linear-gradient(135deg, #0f172a, #1e293b)', border: 'none', cursor: 'pointer',
          boxShadow: '0 4px 14px rgba(15,23,42,0.2), inset 0 1px 0 rgba(255,255,255,0.08)', transition: 'all 0.2s ease',
        }}
        onMouseOver={(e) => lift(e, true, '0 6px 20px rgba(15,23,42,0.3), inset 0 1px 0 rgba(255,255,255,0.08)')}
        onMouseOut={(e) => lift(e, false, '0 4px 14px rgba(15,23,42,0.2), inset 0 1px 0 rgba(255,255,255,0.08)')}
      >
        {t('home:hero.ctaBuy')}
      </button>
      {secondary.map((btn) => (
        <button
          key={btn.path}
          onClick={() => onNavigate(btn.path)}
          style={{
            padding: '10px 24px', borderRadius: '14px', fontSize: '13px', fontWeight: 600, color: '#475569',
            background: GLASS.background, backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
            border: `1px solid ${GLASS.border}`,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 8px rgba(0,0,0,0.03)',
            cursor: 'pointer', transition: 'all 0.2s ease',
          }}
          onMouseOver={(e) => { const s = e.currentTarget.style; s.background = GLASS_HOVER.background; s.borderColor = GLASS_HOVER.border; s.transform = 'translateY(-1px)'; }}
          onMouseOut={(e) => { const s = e.currentTarget.style; s.background = GLASS.background; s.borderColor = GLASS.border; s.transform = 'translateY(0)'; }}
        >
          {btn.label}
        </button>
      ))}
    </div>
  );
};

export default HeroActions;
