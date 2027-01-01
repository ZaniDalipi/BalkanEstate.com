import React from 'react';
import { INVOICE_STATUSES, type InvoiceStatus } from '../../domain/invoice';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';

interface Props { search: string; onSearch: (search: string) => void; status?: InvoiceStatus; onStatus: (status?: InvoiceStatus) => void }

/** Find an invoice, or show only the ones in one state. */
export const InvoiceFilters: React.FC<Props> = ({ search, onSearch, status, onStatus }) => {
  const { t, status: nameOf } = useInvoiceTexts();
  return (
    <div className="space-y-3">
      <input type="search" value={search} maxLength={100} onChange={(event) => onSearch(event.target.value)}
        aria-label={t('admin:invoices.search', 'Find by number, name or email')} placeholder={t('admin:invoices.search', 'Find by number, name or email')}
        className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 text-base focus:outline-none focus:ring-2 focus:ring-primary/30 sm:text-sm" />
      <div role="group" aria-label={t('admin:invoices.filter', 'Status')} className="flex flex-wrap gap-2">
        {[undefined, ...INVOICE_STATUSES].map((one) => (
          <button key={one ?? 'all'} type="button" aria-pressed={status === one} onClick={() => onStatus(one)}
            className={`min-h-[44px] rounded-full border px-4 text-sm font-medium ${status === one ? 'border-primary bg-primary text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}>
            {one ? nameOf(one) : t('admin:invoices.all', 'All')}
          </button>
        ))}
      </div>
    </div>
  );
};
