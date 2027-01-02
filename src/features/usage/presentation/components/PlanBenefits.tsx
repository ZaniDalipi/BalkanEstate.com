import React from 'react';
import { useTranslation } from 'react-i18next';
import { amountText } from '@/src/features/pricing/domain/planNumbers';
import Shimmer from '@/src/features/my-plan/presentation/components/Shimmer';
import type { SoftIconName } from '@/src/shared/illustrations';
import { translateAndReplacePlaceholders, type ProductValues } from '@/src/shared/utils/featurePlaceholders';
import { amountsOf, otherLines } from '../../domain/benefits';
import { isUnlimited, type LimitName } from '../../domain/usage';
import { useLimitName } from '../hooks/useLimitName';
import { useMyUsage } from '../hooks/useMyUsage';
import BenefitCard from './BenefitCard';

const LOOKS: Record<LimitName, { icon: SoftIconName; colour: string; text: string }> = {
  listings: { icon: 'home', colour: 'bg-blue-50', text: 'Post your own properties' },
  agency_listings: { icon: 'building', colour: 'bg-sky-50', text: 'Shared by everybody in the agency' },
  saved_searches: { icon: 'search', colour: 'bg-purple-50', text: 'Get alerts when a new property matches' },
  ai_messages: { icon: 'chat', colour: 'bg-indigo-50', text: 'Ask the AI assistant to find properties, every month' },
  ai_insights: { icon: 'pin', colour: 'bg-green-50', text: 'What is around a property, every month' },
  image_descriptions: { icon: 'photo', colour: 'bg-cyan-50', text: 'AI writes the listing from your photos, every month' },
  room_styles: { icon: 'sofa', colour: 'bg-rose-50', text: 'See a room in another style, every month' },
  promotion_coupons: { icon: 'ticket', colour: 'bg-amber-50', text: 'Promote listings for free, every month' },
};

interface Props {
  plan: string;
  /** The plan's own lines, as staff wrote them in admin. */
  features: readonly string[];
  product: ProductValues | null;
}

/** Everything the plan of this account includes: the amounts first, then the other lines of the plan. */
const PlanBenefits: React.FC<Props> = ({ plan, features, product }) => {
  const { t } = useTranslation(['usage', 'pricing']);
  const nameOf = useLimitName();
  const { data, isPending } = useMyUsage();
  const others = otherLines(features, product).map((feature) => translateAndReplacePlaceholders(feature, product ?? {}, t));
  return (
    <section aria-labelledby="plan-benefits">
      <h3 id="plan-benefits" className="mb-4 text-lg font-bold text-neutral-800">{t('usage:benefits.title', { defaultValue: "What's included in {{plan}}", plan })}</h3>
      {isPending ? (
        <div data-testid="benefits-loading" aria-busy="true" className="grid grid-cols-1 gap-4 md:grid-cols-2">{[0, 1, 2, 3, 4, 5].map((card) => <Shimmer key={card} className="h-[68px] w-full" />)}</div>
      ) : (
        <ul className="grid animate-fade-in grid-cols-1 gap-4 motion-reduce:animate-none md:grid-cols-2">
          {amountsOf(data, product).map((amount) => (
            <BenefitCard key={amount.name} icon={LOOKS[amount.name].icon} colour={LOOKS[amount.name].colour} title={nameOf(amount.name)}
              amount={isUnlimited(amount) ? t('usage:unlimited', 'Unlimited') : amountText(amount.allowed)} text={t(`usage:benefits.${amount.name}`, LOOKS[amount.name].text)} />
          ))}
          {others.map((line) => <BenefitCard key={line} icon="check" colour="bg-neutral-50" title={line} />)}
        </ul>
      )}
    </section>
  );
};

export default PlanBenefits;
