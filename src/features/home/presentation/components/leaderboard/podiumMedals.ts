import type React from 'react';

/** The agent podium's gold, silver and bronze, by rank (0 = first). */
export const AGENT_MEDALS = [
  { border: '#FFD700', glow: 'rgba(255,215,0,0.55)', glowStrong: 'rgba(255,215,0,0.35)', label: '1st', textColor: '#92710A', pillarFrom: 'rgba(255,215,0,0.14)', pillarTo: 'rgba(255,215,0,0.03)' },
  { border: '#C0C0C0', glow: 'rgba(192,192,192,0.4)', glowStrong: 'rgba(192,192,192,0.15)', label: '2nd', textColor: '#5A5A5A', pillarFrom: 'rgba(192,192,192,0.1)', pillarTo: 'rgba(192,192,192,0.02)' },
  { border: '#CD7F32', glow: 'rgba(205,127,50,0.4)', glowStrong: 'rgba(205,127,50,0.15)', label: '3rd', textColor: '#6B3E1A', pillarFrom: 'rgba(205,127,50,0.1)', pillarTo: 'rgba(205,127,50,0.02)' },
] as const;

/** The agency podium's colours, by rank (0 = first). */
export const AGENCY_MEDALS = [
  { bg: '#FFD700', text: '#92710A', glow: 'rgba(255, 215, 0, 0.4)', gradient: 'linear-gradient(135deg, #FFD700, #FFC107)' },
  { bg: '#C0C0C0', text: '#5A5A5A', glow: 'rgba(192, 192, 192, 0.4)', gradient: 'linear-gradient(135deg, #C0C0C0, #A8A8A8)' },
  { bg: '#CD7F32', text: '#6B3E1A', glow: 'rgba(205, 127, 50, 0.4)', gradient: 'linear-gradient(135deg, #CD7F32, #B8722E)' },
] as const;

/** The red "12 pts to #1" pill. */
export const GAP_PILL: React.CSSProperties = {
  background: '#e8320a', color: '#fff', fontWeight: 700, borderRadius: '999px', letterSpacing: '0.02em', whiteSpace: 'nowrap',
};
