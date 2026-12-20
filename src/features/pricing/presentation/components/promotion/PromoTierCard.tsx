import React from 'react';

export interface PromoTierStyle {
  selected: string;
  idle: string;
  price: string;
  check: string;
}

interface Props {
  title: string;
  description: string;
  features: string[];
  price: number;
  durationLabel: string;
  isSelected: boolean;
  style: PromoTierStyle;
  /** "Popular" and similar, above the card. */
  badge?: string;
  onClick: () => void;
}

/** One listing promotion tier (Featured / Highlight / Premium). */
const PromoTierCard: React.FC<Props> = ({ title, description, features, price, durationLabel, isSelected, style, badge, onClick }) => (
  <div
    className={`relative rounded-2xl p-6 flex flex-col cursor-pointer transition-all duration-300 ${isSelected ? style.selected : style.idle}`}
    onClick={onClick}
  >
    {badge && (
      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
        <span className="inline-flex items-center gap-1 bg-primary text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
          {badge}
        </span>
      </div>
    )}
    <h4 className="text-xl font-bold text-gray-900">{title}</h4>
    <p className="text-sm text-gray-600 mt-1">{description}</p>
    <div className="mt-4">
      <span className={`text-3xl font-extrabold ${style.price}`}>€{price}</span>
      <span className="text-sm text-gray-500">+</span>
    </div>
    <p className="text-xs text-gray-500 mt-1">{durationLabel}</p>
    <ul className="mt-4 space-y-2 flex-grow">
      {features.map((feature, i) => (
        <li key={i} className="flex items-center gap-2 text-sm text-gray-700">
          <span className={style.check}>✓</span> {feature}
        </li>
      ))}
    </ul>
  </div>
);

export default PromoTierCard;
