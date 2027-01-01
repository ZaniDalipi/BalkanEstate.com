import React from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { navigate } from '@/src/app/router/navigation';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { FreeCodesPanel } from './FreeCodesPanel';
import { InvoicesPanel } from './InvoicesPanel';
import { SellerPanel } from './SellerPanel';

const TABS = ['invoices', 'codes', 'company'] as const;
type Tab = (typeof TABS)[number];
const NAMES: Record<Tab, string> = { invoices: 'Invoices', codes: 'Free codes', company: 'Company & bank' };

/** Admin › Invoices & codes. The tab is in the address (`?tab=codes`), so Back and links open the right one. */
export const InvoicesAdmin: React.FC = () => {
  const { t } = useInvoiceTexts();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const tab = TABS.find((one) => one === params.get('tab')) ?? 'invoices';
  const open = (next: Tab) => navigate(next === 'invoices' ? pathname : `${pathname}?tab=${next}`, { inPage: true });
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6">
      <h1 className="text-xl font-bold text-gray-900">{t('admin:sidebar.invoices', 'Invoices & codes')}</h1>
      <div role="tablist" aria-label={t('admin:sidebar.invoices', 'Invoices & codes')} className="mb-4 mt-2 flex flex-wrap border-b border-gray-200">
        {TABS.map((one) => (
          <button key={one} id={`invoice-tab-${one}`} type="button" role="tab" aria-selected={tab === one} aria-controls="invoice-panel" onClick={() => open(one)}
            className={`min-h-[44px] border-b-2 px-3 text-sm font-semibold sm:px-4 ${tab === one ? 'border-primary text-primary' : 'border-transparent text-gray-600 hover:text-gray-900'}`}>
            {t(`admin:invoices.tabs.${one}`, NAMES[one])}
          </button>
        ))}
      </div>
      <div id="invoice-panel" role="tabpanel" aria-labelledby={`invoice-tab-${tab}`}>
        {tab === 'invoices' && <InvoicesPanel onSeller={() => open('company')} />}
        {tab === 'codes' && <FreeCodesPanel />}
        {tab === 'company' && <SellerPanel />}
      </div>
    </div>
  );
};
