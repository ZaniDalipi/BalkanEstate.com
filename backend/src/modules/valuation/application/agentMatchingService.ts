import { AppError } from '../../../shared/http/coded';
import { recommendAgents, type Recommendation } from '../domain/agentMatching';
import { methodologyFor, type SubjectType } from '../domain/methodology';
import type { CountryCode } from '../../../shared/places/places';
import type { ValuationOutcome } from '../domain/valuationEngine';
import { findAgentCandidates } from '../infrastructure/agentRepository';
import { loadOwned, type Requester } from './valuationService';
import { marketSettings } from './marketSettings';

export interface AgentRecommendations {
  recommendations: Recommendation[];
  /** Paid placements, labelled and kept apart. None are sold yet. */
  sponsored: Recommendation[];
  consultationEnabled: boolean;
}

/** Up to three local professionals for a valuation the requester owns. */
export async function recommendForValuation(id: string, requester: Requester, preferredLanguage: string | null, now = new Date()): Promise<AgentRecommendations> {
  const run = await loadOwned(id, requester);
  const country = run.countryCode as CountryCode;
  const settings = await marketSettings(country);
  if (!settings.flags.agentMatching) throw AppError.forbidden('FEATURE_DISABLED', 'Agent recommendations are not available in this market yet');
  const m = methodologyFor(run.subjectType as SubjectType);
  const outcome = run.outcome as ValuationOutcome;
  const candidates = await findAgentCandidates({
    countryCode: country, cityId: run.cityId, cityName: run.cityName, lat: run.lat, lng: run.lng,
    propertyTypes: m.supported ? m.comparableTypes : [run.subjectType],
    estimateEur: outcome.estimate?.value ?? null,
  });
  const { recommendations } = recommendAgents(candidates, { cityId: run.cityId, lat: run.lat, lng: run.lng, preferredLanguage }, {
    // Same valuation, same day → same order; tomorrow equals rotate.
    rotationSeed: `${run._id.toString()}:${now.toISOString().slice(0, 10)}`,
  });
  return { recommendations, sponsored: [], consultationEnabled: settings.flags.sellerReferrals };
}
