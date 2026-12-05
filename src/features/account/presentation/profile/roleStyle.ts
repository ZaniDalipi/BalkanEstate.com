import type { SoftIconName } from '@/src/shared/illustrations';
import type { Role } from '../../domain/accountUser';

/** How each role looks: its pill icon and label, and its hint card's colours. */
export const ROLE_PILLS: Record<'buyer' | 'private_seller' | 'agent', { labelKey: string; icon: SoftIconName }> = {
  buyer: { labelKey: 'roles.buyer', icon: 'search' },
  private_seller: { labelKey: 'roles.privateSeller', icon: 'home' },
  agent: { labelKey: 'roles.agent', icon: 'building' },
};

interface HintStyle { icon: SoftIconName; card: string; confirm: string; dot: string }

const BLUE = { card: 'bg-blue-50/80 border-blue-200/60 text-blue-800', confirm: 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200', dot: 'bg-blue-500' };
const EMERALD = { card: 'bg-emerald-50/80 border-emerald-200/60 text-emerald-800', confirm: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200', dot: 'bg-emerald-500' };
const INDIGO = { card: 'bg-indigo-50/80 border-indigo-200/60 text-indigo-800', confirm: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200', dot: 'bg-indigo-500' };
const GRAY = { card: 'bg-gray-50/80 border-gray-200/60 text-gray-800', confirm: 'bg-gray-600 hover:bg-gray-700 text-white shadow-gray-200', dot: 'bg-gray-500' };

export const ROLE_HINT_STYLE: Record<Role, HintStyle> = {
  buyer: { icon: 'search', ...BLUE },
  private_seller: { icon: 'home', ...EMERALD },
  agent: { icon: 'building', ...INDIGO },
  admin: { icon: 'gear', ...GRAY },
  super_admin: { icon: 'shield', ...GRAY },
};

export const HINT_CARD = 'rounded-2xl border p-4 backdrop-blur-sm transition-all duration-200 animate-in fade-in slide-in-from-top-2';
export const HINT_CANCEL = 'flex-1 px-3 py-2 text-xs font-semibold rounded-xl border border-current/20 bg-white/40 hover:bg-white/60 transition-colors';
