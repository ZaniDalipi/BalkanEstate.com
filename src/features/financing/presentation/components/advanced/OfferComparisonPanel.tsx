import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import OfferForm from './OfferForm';
import OfferTable from './OfferTable';
import { Note } from './Figure';
import { blankOffer, MAX_OFFERS, offerFromForm, type OfferFormValues } from '../../../domain/offerForm';
import { evaluateOffer, offerHighlights, type BankOffer } from '../../../domain/offers';
import type { PanelProps } from './panelTypes';

/** Up to three offers the user copies from bank documents. Nothing is recommended. */
const OfferComparisonPanel: React.FC<PanelProps> = ({ model, fmt }) => {
  const { t } = useTranslation('calculators');
  const nextId = useRef(2);
  const seed = (id: string) => blankOffer(id, fmt.num(Math.round(model.totals.financedPrincipal)), String(model.input.months / 12), fmt.num(model.input.annualRatePct));
  const [forms, setForms] = useState<OfferFormValues[]>(() => [seed('offer-1')]);
  const parsed = forms.map(offerFromForm);
  const valid = parsed.flatMap((p) => (p.ok ? [p.value] : [])) as BankOffer[];
  // At most three schedules of ≤ 480 rows: cheap enough to evaluate every render.
  const results = valid.map((o) => evaluateOffer(o, model.result.propertyPrice));
  const highlights = offerHighlights(valid, results);

  const add = () => {
    const id = `offer-${nextId.current}`;
    nextId.current += 1;
    setForms((f) => [...f, seed(id)]);
  };
  return (
    <div className="space-y-3">
      <Note>{t('financing.offers.intro', { defaultValue: 'Copy the figures from each bank\'s offer. These are values you enter yourself; BalkanEstate does not verify them and does not recommend any bank.' })}</Note>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {forms.map((f, i) => {
          const p = parsed[i];
          return (
            <OfferForm
              key={f.id}
              index={i}
              values={f}
              errors={p.ok === false ? p.errors : {}}
              onChange={(next) => setForms((all) => all.map((x) => (x.id === next.id ? next : x)))}
              onRemove={forms.length > 1 ? () => setForms((all) => all.filter((x) => x.id !== f.id)) : undefined}
            />
          );
        })}
      </div>
      {forms.length < MAX_OFFERS && (
        <button type="button" onClick={add} className="min-h-[44px] rounded-full border border-primary px-4 text-sm font-semibold text-primary hover:bg-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
          {t('financing.offers.add', { defaultValue: 'Add another offer' })}
        </button>
      )}
      {valid.length > 0 && <OfferTable offers={valid} results={results} highlights={highlights} fmt={fmt} />}
      <Note>{t('financing.offers.aprcNote', { defaultValue: 'The APRC column shows what the bank stated. It is not used to calculate the payment, which uses the nominal rate.' })}</Note>
    </div>
  );
};

export default OfferComparisonPanel;
