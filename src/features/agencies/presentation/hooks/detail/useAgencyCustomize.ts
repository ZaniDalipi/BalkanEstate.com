import { useNotification } from '@/src/shared/hooks/useNotification';
import { updateAgency } from '../../../data/agencyApi';
import { GRADIENT_PRESETS } from '../../../domain/agencyGradient';
import type { AgencyDetail } from '../../../domain/agencyTypes';
import type { AgencyPatch } from './useAgencyPageData';
import { useAgencyT } from './useAgencyT';

/** The admins' settings on the page itself: the cover gradient and the invitation code. */
export const useAgencyCustomize = (agency: AgencyDetail, patch: AgencyPatch, isAdmin: boolean) => {
  const t = useAgencyT();
  const { success, error } = useNotification();

  /** A gradient replaces the cover image (shown at once, put back if saving fails). */
  const selectGradient = async (presetId: string) => {
    if (!isAdmin) return;
    const preset = GRADIENT_PRESETS.find(g => g.id === presetId);
    if (!preset) return;
    const previous = { coverGradient: agency.coverGradient, coverImage: agency.coverImage };
    patch(a => ({ ...a, coverGradient: preset.gradient, coverImage: '' }));
    try {
      const result = await updateAgency(agency._id, { coverGradient: preset.gradient, coverImage: '' });
      patch(a => ({ ...a, ...result.agency }));
      await success(t('messages.gradientUpdatedTitle', 'Gradient Updated'), t('messages.gradientUpdated'));
    } catch (err) {
      patch(a => ({ ...a, ...previous }));
      await error(t('messages.errorTitle', 'Error'), err instanceof Error ? err.message : t('messages.gradientUpdateFailed', 'Failed to update gradient'));
    }
  };

  const generateInvitationCode = async () => {
    try {
      const result = await updateAgency(agency._id || agency.id, { generateInvitationCode: true });
      const code = result.agency?.invitationCode;
      if (code) {
        patch(a => ({ ...a, invitationCode: code }));
        await success(t('invitationCode.generatedTitle', 'Code Generated'), t('invitationCode.generatedMessage', 'Invitation code has been generated successfully'));
      }
    } catch {
      await error(t('messages.errorTitle', 'Error'), t('invitationCode.generateFailed', 'Failed to generate invitation code'));
    }
  };

  return { selectGradient, generateInvitationCode };
};
