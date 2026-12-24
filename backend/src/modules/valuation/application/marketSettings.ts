/** Flags and engine config for one market: env switches + the admin's stored config. */

import { createHash } from 'crypto';
import { DEFAULT_ENGINE_CONFIG, withOverrides, type EngineConfig } from '../domain/config';
import { resolveMarketFlags, type MarketFlags } from '../domain/featureFlags';
import type { CountryCode } from '../../../shared/places/places';
import ValuationMarketConfig, { type IValuationMarketConfig } from '../infrastructure/models/ValuationMarketConfig';

export interface MarketSettings {
  flags: MarketFlags;
  engine: EngineConfig;
  configHash: string;
  attributionDays: number;
  referralExpiryHours: number;
  requiredAgreementVersion: string;
}

export const DEFAULT_AGREEMENT_VERSION = 'referral-partner-2026-12';

export async function marketSettings(country: CountryCode): Promise<MarketSettings> {
  const stored = await ValuationMarketConfig.findOne({ countryCode: country }).lean<IValuationMarketConfig>();
  const flags = resolveMarketFlags(process.env, stored ?? undefined, country);
  const engine = withOverrides(DEFAULT_ENGINE_CONFIG, { thresholds: stored?.thresholds });
  const configHash = createHash('sha256').update(JSON.stringify(engine)).digest('hex').slice(0, 16);
  return {
    flags, engine, configHash,
    attributionDays: stored?.attributionDays ?? 180,
    referralExpiryHours: stored?.referralExpiryHours ?? 72,
    requiredAgreementVersion: stored?.requiredAgreementVersion ?? DEFAULT_AGREEMENT_VERSION,
  };
}
