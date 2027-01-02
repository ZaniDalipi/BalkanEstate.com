import React from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

interface Props { icon: SoftIconName; title: string; amount?: string; text?: string; colour: string }

/** One thing a plan includes. */
const BenefitCard: React.FC<Props> = ({ icon, title, amount, text, colour }) => (
  <li className={`flex gap-3 rounded-lg p-3 ${text ? 'items-start' : 'items-center'} ${colour}`}>
    <SoftIcon name={icon} className="h-9 w-9 flex-shrink-0" />
    <div className="min-w-0 flex-1">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold text-neutral-800">
        <span className="min-w-0 break-words">{title}</span>{amount && <span className="tabular-nums text-primary">{amount}</span>}
      </p>
      {text && <p className="text-sm text-neutral-600">{text}</p>}
    </div>
  </li>
);

export default BenefitCard;
