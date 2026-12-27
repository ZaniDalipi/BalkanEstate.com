import React from 'react';
import { useTranslation } from 'react-i18next';
import { PORTFOLIO_SORTS, type PortfolioSort } from '../../domain/portfolioFilters';
import { FIELD } from './filterStyles';

/** The order of the listings. */
const PortfolioSortSelect: React.FC<{ sort: PortfolioSort; onChange: (sort: PortfolioSort) => void }> = ({ sort, onChange }) => {
  const { t } = useTranslation('search');
  const names: Record<PortfolioSort, string> = {
    newest: t('search:sort.newest', 'Newest'),
    'price-asc': t('search:sort.priceAsc', 'Price: Low to High'),
    'price-desc': t('search:sort.priceDesc', 'Price: High to Low'),
    'size-desc': t('search:sort.areaDesc', 'Area: Large to Small'),
  };

  return (
    <select
      value={sort}
      onChange={(e) => onChange(PORTFOLIO_SORTS.find((each) => each === e.target.value) ?? 'newest')}
      aria-label={t('search:sort.sortBy', 'Sort by')}
      className={`select-chevron ${FIELD} pl-3 sm:w-auto`}
    >
      {PORTFOLIO_SORTS.map((each) => <option key={each} value={each}>{names[each]}</option>)}
    </select>
  );
};

export default PortfolioSortSelect;
