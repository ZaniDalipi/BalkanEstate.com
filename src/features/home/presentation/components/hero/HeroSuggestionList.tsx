import React from 'react';
import { useTranslation } from 'react-i18next';
import { splitHighlights } from '@/shared/search';
import type { Suggestion } from '@/src/features/search';

interface Group { labelKey?: string; suggestions: Suggestion[] }

/** A row's icon: a house, a clock (recent), a magnifier (query) or a pin (place). */
const SuggestionIcon: React.FC<{ type: Suggestion['type'] }> = ({ type }) => (
  <svg className="w-4 h-4 text-slate-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    {type === 'property' ? (
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.5a1.125 1.125 0 001.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21.375h4.125A1.125 1.125 0 0019.5 20.25V9.75" />
    ) : type === 'recent' ? (
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    ) : type === 'query' ? (
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
    ) : (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
      </>
    )}
  </svg>
);

const ELLIPSIS: React.CSSProperties = { display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

/** The hero's grouped suggestions, with the typed text in bold. Picked on mousedown, before the input blurs. */
const HeroSuggestionList: React.FC<{ groups: Group[]; query: string; onPick: (s: Suggestion) => void }> = ({ groups, query, onPick }) => {
  const { t } = useTranslation(['home', 'search']);
  return (
    <div style={{
      position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '6px', borderRadius: '16px', overflow: 'hidden',
      // Near-opaque, not merely frosted: the hero's action buttons sit directly
      // under this panel and would ghost through the suggestions.
      background: 'rgba(255,255,255,0.985)', backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)',
      border: '1px solid rgba(226,232,240,0.7)', boxShadow: '0 12px 40px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.9)',
      zIndex: 50, maxHeight: '320px', overflowY: 'auto',
    }}>
      {groups.map((group) => (
        <React.Fragment key={group.labelKey || 'primary'}>
          {group.labelKey && (
            <div style={{ padding: '8px 16px 4px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#94a3b8' }}>
              {t(group.labelKey)}
            </div>
          )}
          {group.suggestions.map((suggestion) => (
            <button
              key={suggestion.id}
              onMouseDown={() => onPick(suggestion)}
              style={{
                display: 'flex', alignItems: 'center', gap: '10px', width: '100%', padding: '10px 16px',
                background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '13px', color: '#334155',
                transition: 'background 0.15s',
              }}
              onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(248,250,252,0.8)'; }}
              onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <SuggestionIcon type={suggestion.type} />
              <span style={{ minWidth: 0, flex: 1 }}>
                <span style={ELLIPSIS}>
                  {suggestion.type === 'query'
                    ? suggestion.title
                    : splitHighlights(suggestion.title, query).map((part, index) => (
                        <React.Fragment key={index}>
                          {part.match ? <strong style={{ fontWeight: 600, color: '#0f172a' }}>{part.text}</strong> : part.text}
                        </React.Fragment>
                      ))}
                </span>
                {suggestion.subtitle && <span style={{ ...ELLIPSIS, fontSize: '11px', color: '#94a3b8' }}>{suggestion.subtitle}</span>}
              </span>
            </button>
          ))}
        </React.Fragment>
      ))}
    </div>
  );
};

export default HeroSuggestionList;
