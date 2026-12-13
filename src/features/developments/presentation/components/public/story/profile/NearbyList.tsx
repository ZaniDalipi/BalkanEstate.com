import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Building2, Bus, Dumbbell, GraduationCap, HeartPulse, Landmark, MapPin, Pill, Plane, School, ShoppingBag, ShoppingCart, Trees, Umbrella, UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import type { NearbyKind, NearbyPlace } from '../../../../../domain/types';

const ICON: Record<NearbyKind, LucideIcon> = {
  centre: Landmark,
  school: School,
  kindergarten: School,
  university: GraduationCap,
  supermarket: ShoppingCart,
  shopping: ShoppingBag,
  pharmacy: Pill,
  hospital: HeartPulse,
  park: Trees,
  gym: Dumbbell,
  restaurant: UtensilsCrossed,
  transit: Bus,
  beach: Umbrella,
  airport: Plane,
  other: MapPin,
};

/** "What's nearby" beside the map: each place with its icon, name and travel time, quickest first. */
export const NearbyList: React.FC<{ places: NearbyPlace[] }> = ({ places }) => {
  const { t } = useTranslation('developments');
  if (places.length === 0) return null;
  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-6">
      <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
        <Building2 className="h-4 w-4" aria-hidden="true" />
        {t('profile.nearby.title', "What's nearby")}
      </h3>
      <ul className="mt-4 divide-y divide-slate-100">
        {places.map((p, i) => {
          const Icon = ICON[p.kind] ?? MapPin;
          return (
            <li key={`${p.kind}-${i}`} className="flex items-center gap-3 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-700">
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">{t(`profile.nearby.kinds.${p.kind}`)}</span>
                {p.name && <span className="block truncate text-xs text-slate-500">{p.name}</span>}
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-primary/[0.07] px-2.5 py-1 text-xs font-semibold text-primary">
                {t(`profile.nearby.time.${p.mode}`, { n: p.minutes })}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
