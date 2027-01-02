import type { Request } from 'express';
import { paymentProviderFactory } from '../infrastructure/paymentProviderFactory';
import { handle } from '../../../shared/http/coded';
import { readFields, text } from '../../../shared/validation';

/** Public facts about how people in a country can pay. */

const countryOf = (req: Request): string =>
  readFields(req.params, { countryCode: text({ min: 2, max: 2, pattern: /^[A-Za-z]{2}$/ }) }).countryCode.toUpperCase();

export const getPaymentProviders = handle(async (req, res) => {
  const countryCode = countryOf(req);
  const mapping = paymentProviderFactory.getCountryMapping(countryCode);
  const provider = paymentProviderFactory.getProviderForCountry(countryCode);
  res.status(200).json({
    success: true, countryCode, countryName: mapping?.countryName ?? 'Unknown', provider,
    providerInfo: paymentProviderFactory.getProviderInfo(provider),
    isEU: mapping?.isEU ?? false, isSEPA: mapping?.isSEPA ?? false, currency: mapping?.currency ?? 'EUR',
    supportedMethods: ['card', 'bank_transfer', 'wallet'],
  });
}, 'Error getting providers');

export const getSupportedCountries = handle(async (_req, res) => {
  res.status(200).json({
    success: true,
    countries: paymentProviderFactory.getSupportedCountries().map((c) => ({ ...c, providerInfo: paymentProviderFactory.getProviderInfo(c.provider) })),
    stripeCountries: paymentProviderFactory.getCountriesByProvider('stripe'),
    paddleCountries: paymentProviderFactory.getCountriesByProvider('paddle'),
  });
}, 'Error getting countries');

export const getAvailablePaymentMethods = handle(async (req, res) => {
  const countryCode = countryOf(req);
  const mapping = paymentProviderFactory.getCountryMapping(countryCode);
  res.status(200).json({
    success: true, countryCode, methods: paymentProviderFactory.getAvailablePaymentMethods(countryCode),
    provider: mapping?.provider ?? 'paysera', isEU: mapping?.isEU ?? false, isSEPA: mapping?.isSEPA ?? false,
  });
}, 'Error getting payment methods');
