import React from 'react';
import { Button } from '@/src/shared/components/ui/Button';
import { pagesOf, type Page } from '../../domain/invoice';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { LoadFailed } from './LoadFailed';

interface Props<T> {
  data: Page<T> | undefined;
  isFetching: boolean;
  error: unknown;
  onRetry: () => void;
  onPage: (page: number) => void;
  empty: string;
  children: (item: T) => React.ReactNode;
}

/** A list with its placeholders, its failure, "nothing here" and its pages. */
export function ListState<T>({ data, isFetching, error, onRetry, onPage, empty, children }: Props<T>) {
  const { t } = useInvoiceTexts();
  if (error && !data) return <LoadFailed error={error} onRetry={onRetry} isRetrying={isFetching} />;
  if (!data) return <div aria-busy="true" data-testid="list-loading" className="space-y-3">{[0, 1, 2].map((one) => <div key={one} className="h-32 animate-shimmer rounded-2xl bg-gray-200 motion-reduce:animate-none" />)}</div>;
  if (data.items.length === 0) return <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-600">{empty}</p>;
  const pages = pagesOf(data);
  return (
    <div className="space-y-4">
      <ul aria-busy={isFetching} className={`space-y-3 animate-fade-in transition-opacity motion-reduce:animate-none ${isFetching ? 'opacity-60' : ''}`}>{data.items.map(children)}</ul>
      {pages > 1 && (
        <nav aria-label={t('admin:residences.pages', 'Pages')} className="flex items-center justify-between gap-2">
          <Button variant="outline" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>{t('admin:residences.prev', 'Previous')}</Button>
          <span className="text-sm text-gray-600">{t('admin:residences.pageOf', { page: data.page, pages, defaultValue: 'Page {{page}} of {{pages}}' })}</span>
          <Button variant="outline" disabled={data.page >= pages} onClick={() => onPage(data.page + 1)}>{t('admin:residences.next', 'Next')}</Button>
        </nav>
      )}
    </div>
  );
}
