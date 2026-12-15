import { useEffect, useState } from 'react';
import type { PropertyValuation, ValuationInput } from '../../domain/valuation';
import { mergeHistories } from '../../domain/valuationHistory';
import { clearHistory, readHistory, removeValuation, saveValuation } from '../../data/valuationHistoryStore';
import { useCreateValuation, useValuationHistory } from './useValuation';

/**
 * The valuation page's flow: submit → report, and the history of past reports
 * (on this device, merged with the server's for a signed-in user).
 */
export function useValuationFlow(isAuthenticated: boolean) {
  const [valuation, setValuation] = useState<PropertyValuation | null>(null);
  const [history, setHistory] = useState<PropertyValuation[]>([]);

  const { mutate: createValuation, isPending } = useCreateValuation();
  // Server-backed history (signed-in users only) is merged with the local list.
  const { data: serverHistory } = useValuationHistory(25, isAuthenticated);

  // Load device-local history once on mount.
  useEffect(() => {
    setHistory(readHistory());
  }, []);

  // Merge in server history whenever it arrives.
  useEffect(() => {
    if (serverHistory && serverHistory.length > 0) {
      setHistory((local) => mergeHistories(local, serverHistory));
    }
  }, [serverHistory]);

  const handleSubmit = (data: ValuationInput) => {
    createValuation(data, {
      onSuccess: (result) => {
        // The API may not echo the newer room fields; keep what the user entered
        // so the report and saved history reflect the full room layout.
        const enriched: PropertyValuation = {
          ...result,
          livingRooms: result.livingRooms ?? data.livingRooms,
          kitchens: result.kitchens ?? data.kitchens,
          diningRooms: result.diningRooms ?? data.diningRooms,
          toilets: result.toilets ?? data.toilets,
          storageRooms: result.storageRooms ?? data.storageRooms,
          offices: result.offices ?? data.offices,
        };
        setValuation(enriched);
        setHistory(saveValuation(enriched)); // auto-save every completed valuation
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      onError: () => {
        // Surfaced by the form's own error state / QueryErrorBoundary.
      },
    });
  };

  const handleNewValuation = () => {
    setValuation(null);
  };

  const handleOpenHistory = (item: PropertyValuation) => {
    setValuation(item);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRemoveHistory = (key: string) => {
    setHistory(removeValuation(key));
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistory([]);
  };

  return {
    valuation, history, isPending,
    handleSubmit, handleNewValuation, handleOpenHistory, handleRemoveHistory, handleClearHistory,
  };
}
