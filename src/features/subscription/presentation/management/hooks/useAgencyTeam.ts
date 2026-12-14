import { useCallback, useEffect, useState } from 'react';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { serverMessage } from '@/src/infrastructure/api/apiErrors';
import { generateAgentCoupons, getAgencyTeamCoupons, getOwnedAgency, sendPromotionCouponsEmail, unlessRefused } from '../../../data/subscriptionApi';
import { toAgencyTeamData } from '../../../domain/agencyTeam';
import type { AgencyTeamData } from '../../../domain/subscriptionTypes';

const SENT_MS = 3000;

/**
 * The agency's invitation code and coupons, for the owner's team section:
 * reloaded with the tab's other data, cleared when the user leaves the agency
 * or the agency plan is revoked. Generating coupons and emailing the promotion
 * coupons report failures through `onError`.
 */
export function useAgencyTeam(
  agencyId: string | undefined,
  refreshKey: number,
  maxAgents: number,
  bumpRefresh: () => void,
  onError: (message: string) => void,
) {
  const [team, setTeam] = useState<AgencyTeamData | null>(null);
  const [generatingCoupons, setGeneratingCoupons] = useState(false);
  const [sendingPromotionEmail, setSendingPromotionEmail] = useState(false);
  const [promotionEmailSent, setPromotionEmailSent] = useState(false);

  useEffect(() => {
    if (!agencyId) {
      setTeam(null);
      return;
    }
    if (!tokenService.getAccessToken()) return;
    let current = true;
    (async () => {
      try {
        const agency = await getOwnedAgency(agencyId);
        const coupons = await unlessRefused(getAgencyTeamCoupons(agencyId));
        if (current) setTeam(toAgencyTeamData(agency, coupons, maxAgents));
      } catch {
        // Keep what is shown
      }
    })();
    return () => { current = false; };
  }, [agencyId, refreshKey, maxAgents]);

  useEffect(() => {
    const revoked = () => setTeam(null);
    window.addEventListener('subscriptionRevoked', revoked);
    return () => window.removeEventListener('subscriptionRevoked', revoked);
  }, []);

  useEffect(() => {
    if (!promotionEmailSent) return;
    const timer = setTimeout(() => setPromotionEmailSent(false), SENT_MS);
    return () => clearTimeout(timer);
  }, [promotionEmailSent]);

  const generateCoupons = useCallback(async () => {
    if (!team?.agencyId) return;
    setGeneratingCoupons(true);
    try {
      await generateAgentCoupons(team.agencyId);
      bumpRefresh();
    } catch (error) {
      onError(serverMessage(error) || 'Failed to generate coupons');
    } finally {
      setGeneratingCoupons(false);
    }
  }, [team?.agencyId, bumpRefresh, onError]);

  const sendPromotionEmail = useCallback(async () => {
    if (!team?.agencyId) return;
    setSendingPromotionEmail(true);
    setPromotionEmailSent(false);
    try {
      await sendPromotionCouponsEmail(team.agencyId);
      setPromotionEmailSent(true);
    } catch (error) {
      onError(serverMessage(error) || 'Failed to send promotion coupons email');
    } finally {
      setSendingPromotionEmail(false);
    }
  }, [team?.agencyId, onError]);

  return { team, generatingCoupons, sendingPromotionEmail, promotionEmailSent, generateCoupons, sendPromotionEmail };
}
