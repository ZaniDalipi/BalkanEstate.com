import { useTranslation } from 'react-i18next';
import type { PortfolioStatus } from '../../domain/portfolioView';

/** The names of the status tabs. */
export function useStatusNames(): Record<PortfolioStatus, string> {
  const { t } = useTranslation('property');
  return {
    active: t('property:portfolio.active', 'Active listings'),
    sold: t('property:portfolio.sold', 'Sold'),
    rented: t('property:portfolio.rented', 'Rented'),
  };
}
