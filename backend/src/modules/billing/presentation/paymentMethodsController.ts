import { Request, Response } from 'express';
import { paymentProviderFactory } from '../infrastructure/paymentProviderFactory';

/**
 * @desc    Get available payment providers for a country
 * @route   GET /api/payments/providers/:countryCode
 * @access  Public
 */
export const getPaymentProviders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { countryCode } = req.params;

    if (!countryCode) {
      res.status(400).json({ message: 'Country code is required' });
      return;
    }

    const code = countryCode as string;
    const mapping = paymentProviderFactory.getCountryMapping(code.toUpperCase());
    const provider = paymentProviderFactory.getProviderForCountry(code);
    const providerInfo = paymentProviderFactory.getProviderInfo(provider);

    res.status(200).json({
      success: true,
      countryCode: code.toUpperCase(),
      countryName: mapping?.countryName || 'Unknown',
      provider,
      providerInfo,
      isEU: mapping?.isEU || false,
      isSEPA: mapping?.isSEPA || false,
      currency: mapping?.currency || 'EUR',
      supportedMethods: provider === 'stripe'
        ? ['card', 'sepa_debit', 'apple_pay', 'google_pay']
        : ['card', 'bank_transfer', 'wallet'],
    });
  } catch (error: any) {
    console.error('Error getting payment providers:', error);
    res.status(500).json({ message: 'Error getting providers' });
  }
};

/**
 * @desc    Get all supported countries and their payment providers
 * @route   GET /api/payments/supported-countries
 * @access  Public
 */
export const getSupportedCountries = async (_req: Request, res: Response): Promise<void> => {
  try {
    const countries = paymentProviderFactory.getSupportedCountries();

    res.status(200).json({
      success: true,
      countries: countries.map(c => ({
        ...c,
        providerInfo: paymentProviderFactory.getProviderInfo(c.provider),
      })),
      stripeCountries: paymentProviderFactory.getCountriesByProvider('stripe'),
      paddleCountries: paymentProviderFactory.getCountriesByProvider('paddle'),
    });
  } catch (error: any) {
    console.error('Error getting supported countries:', error);
    res.status(500).json({ message: 'Error getting countries' });
  }
};

/**
 * @desc    Get available payment methods for a country
 * @route   GET /api/payments/methods/:countryCode
 * @access  Public
 */
export const getAvailablePaymentMethods = async (req: Request, res: Response): Promise<void> => {
  try {
    const countryCode = req.params.countryCode as string;
    if (!countryCode) {
      res.status(400).json({ message: 'Country code is required' });
      return;
    }

    const code = countryCode.toUpperCase();
    const methods = paymentProviderFactory.getAvailablePaymentMethods(code);
    const mapping = paymentProviderFactory.getCountryMapping(code);

    res.status(200).json({
      success: true,
      countryCode: code,
      methods,
      provider: mapping?.provider || 'paysera',
      isEU: mapping?.isEU || false,
      isSEPA: mapping?.isSEPA || false,
    });
  } catch (error: any) {
    console.error('Error getting payment methods:', error);
    res.status(500).json({ message: 'Error getting payment methods' });
  }
};
