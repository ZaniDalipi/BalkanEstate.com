/** The promotion card's colours and icons per tier. */
import type { SoftIconName } from '@/src/shared/illustrations';

export const TIER_CONFIG: Record<string, { color: string; bg: string; label: string; icon: SoftIconName }> = {
  premium: { color: 'text-amber-700', bg: 'bg-amber-100', label: 'Premium Premiere', icon: 'crown' },
  highlight: { color: 'text-sky-700', bg: 'bg-sky-100', label: 'Highlight', icon: 'star' },
  featured: { color: 'text-violet-600', bg: 'bg-violet-50', label: 'Featured', icon: 'star' },
  standard: { color: 'text-gray-700', bg: 'bg-gray-100', label: 'Standard', icon: 'clipboard' },
};

const BORDER: Record<string, string> = {
  premium: 'border-amber-400 shadow-[0_0_15px_rgba(255,184,0,0.25)]',
  highlight: 'border-sky-400 shadow-[0_0_15px_rgba(14,165,233,0.25)]',
  featured: 'border-violet-500 shadow-[0_0_12px_rgba(124,58,237,0.2)]',
};
const PROGRESS: Record<string, string> = { premium: 'bg-amber-500', highlight: 'bg-primary', featured: 'bg-primary' };

export const cardBorder = (tier: string) => BORDER[tier] ?? 'border-gray-200';
export const progressBar = (tier: string) => PROGRESS[tier] ?? 'bg-gray-500';
