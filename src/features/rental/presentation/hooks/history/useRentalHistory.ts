import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { getCurrencySymbol } from '@/src/shared/utils/currency';
import { addRentalHistoryEntry, deleteRentalHistoryEntry } from '@/src/features/properties';
import {
  EMPTY_HISTORY_FORM, entryDuration, entryIncome, formatHistoryMoney, groupByYear, historyDateLocale,
  historyEntries, historyEntryPayload, historyFormComplete, totalIncome, yearsNewestFirst,
  type HistoryEntry, type HistoryForm,
} from '../../../domain/rentalHistory';

/** The history timeline's data and the owner's add / delete actions. */
export function useRentalHistory(property: Property, onPropertyUpdate?: (property: Property) => void) {
  const { t, i18n } = useTranslation(['rental', 'common']);
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState<HistoryForm>(EMPTY_HISTORY_FORM);
  const now = Date.now();
  const { rentedUntil } = property;

  const entries = useMemo(() => historyEntries(property, Date.now()), [property]);
  const byYear = useMemo(() => groupByYear(entries), [entries]);
  const currencySymbol = getCurrencySymbol(property.country);
  const locale = historyDateLocale(i18n.language);

  const income = (entry: HistoryEntry) => entryIncome(entry, rentedUntil, now);
  const duration = (entry: HistoryEntry) => {
    const d = entryDuration(entry, rentedUntil, now);
    return d.unit === 'days' ? t('rental:history.days', { count: d.count }) : t('rental:history.months', { count: d.count });
  };

  const setField = (key: keyof HistoryForm, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  const addEntry = async () => {
    if (!historyFormComplete(form)) return;
    setIsSubmitting(true);
    try {
      const updated = await addRentalHistoryEntry(property.id, historyEntryPayload(form));
      onPropertyUpdate?.(updated);
      setForm(EMPTY_HISTORY_FORM);
      setShowAddForm(false);
    } catch {
      // Error handled silently
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteEntry = async (entryId: string) => {
    try {
      const updated = await deleteRentalHistoryEntry(property.id, entryId);
      onPropertyUpdate?.(updated);
    } catch {
      // Error handled silently
    }
  };

  return {
    entries,
    byYear,
    years: yearsNewestFirst(byYear),
    totalIncome: totalIncome(entries, rentedUntil, now),
    income,
    yearIncome: (year: number) => totalIncome(byYear[year] || [], rentedUntil, now),
    duration,
    currencySymbol,
    money: (n: number) => formatHistoryMoney(currencySymbol, n),
    formatDate: (ts: number) => new Date(ts).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }),
    showAddForm, setShowAddForm, form, setField, canSave: historyFormComplete(form), isSubmitting, addEntry, deleteEntry,
  };
}

export type RentalHistoryState = ReturnType<typeof useRentalHistory>;
