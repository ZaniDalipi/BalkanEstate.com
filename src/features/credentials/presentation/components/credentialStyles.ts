import type { SoftIconName } from '@/src/shared/illustrations';
import type { CredentialStatus, CredentialType } from '../../domain/credential';

/** How each kind of credential looks: its icon, band gradient and accent colour. */
export const TYPE_STYLE: Record<CredentialType, { icon: SoftIconName; gradient: string; accent: string }> = {
  license: { icon: 'shield', gradient: 'from-emerald-400 to-emerald-600', accent: 'text-emerald-600' },
  certification: { icon: 'gradCap', gradient: 'from-blue-400 to-indigo-600', accent: 'text-blue-600' },
  award: { icon: 'trophy', gradient: 'from-amber-400 to-orange-500', accent: 'text-amber-600' },
  membership: { icon: 'users', gradient: 'from-violet-400 to-purple-600', accent: 'text-violet-600' },
};

/** The dot beside a credential's review state. */
export const STATUS_DOT: Record<CredentialStatus, string> = {
  verified: 'bg-green-500',
  pending: 'bg-amber-400',
  rejected: 'bg-red-500',
  expired: 'bg-gray-400',
};

export const typeStyleOf = (type: string) => TYPE_STYLE[type as CredentialType] || TYPE_STYLE.certification;
export const statusDotOf = (status: string) => STATUS_DOT[status as CredentialStatus] || STATUS_DOT.pending;
