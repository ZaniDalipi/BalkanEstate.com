import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import ValuationForm from './ValuationForm';
import ValuationResult from './ValuationResult';
import ValuationHistory from './ValuationHistory';
import { useCreateValuation, useValuationHistory } from '../hooks/useValuation';
import type { ValuationInput, PropertyValuation } from '../../domain/valuation';
import { mergeHistories } from '../../domain/valuationHistory';
import { readHistory, saveValuation, removeValuation, clearHistory } from '../../data/valuationHistoryStore';

/**
 * Valuation V1, unchanged in behaviour: the rollback path while V2 is off
 * for a market (VALUATION_V2_ENABLED / VALUATION_V2_MARKETS).
 */
const LegacyValuationSection: React.FC<{ isAuthenticated: boolean; onShowingResult: (showing: boolean) => void }> = ({ isAuthenticated, onShowingResult }) => {
  const reduce = useReducedMotion();
  const [valuation, setValuation] = useState<PropertyValuation | null>(null);
  const [history, setHistory] = useState<PropertyValuation[]>(() => readHistory());
  const { mutate: createValuation, isPending } = useCreateValuation();
  const { data: serverHistory } = useValuationHistory(25, isAuthenticated);
  const serverItems = serverHistory && serverHistory.length > 0 ? serverHistory : null;
  const shown = serverItems ? mergeHistories(history, serverItems) : history;

  useEffect(() => { onShowingResult(!!valuation); }, [valuation, onShowingResult]);

  const open = (v: PropertyValuation) => { setValuation(v); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const handleSubmit = (data: ValuationInput) => {
    createValuation(data, {
      onSuccess: (result) => {
        // The API may not echo the room fields; keep what the user entered.
        const enriched: PropertyValuation = {
          ...result,
          livingRooms: result.livingRooms ?? data.livingRooms,
          kitchens: result.kitchens ?? data.kitchens,
          diningRooms: result.diningRooms ?? data.diningRooms,
          toilets: result.toilets ?? data.toilets,
          storageRooms: result.storageRooms ?? data.storageRooms,
          offices: result.offices ?? data.offices,
        };
        setHistory(saveValuation(enriched));
        open(enriched);
      },
    });
  };

  if (valuation) return <ValuationResult valuation={valuation} onNewValuation={() => setValuation(null)} />;
  return (
    <>
      <motion.div initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.3, delay: 0.2 }}
        className="relative overflow-hidden rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-lg shadow-neutral-200/50 sm:p-8">
        <div className="absolute right-0 top-0 h-32 w-32 rounded-bl-full bg-primary/5" />
        <ValuationForm onSubmit={handleSubmit} isLoading={isPending} />
      </motion.div>
      {shown.length > 0 && (
        <div className="mt-10">
          <ValuationHistory items={shown} onOpen={open} onRemove={(key) => setHistory(removeValuation(key))} onClear={() => { clearHistory(); setHistory([]); }} />
        </div>
      )}
    </>
  );
};

export default LegacyValuationSection;
