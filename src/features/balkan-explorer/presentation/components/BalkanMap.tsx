import React, { useId, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { countryGeometry } from '../../data/balkanMap';
import { HUB_COUNTRY_CODE } from '../../domain/explorerCountries';
import type { Point } from '../../domain/mapProjection';
import { MAP_HEIGHT, MAP_WIDTH } from '../../domain/mapProjection';
import type { BalkanExplorer } from '../hooks/useBalkanExplorer';
import { useAnimatedView } from '../hooks/useAnimatedView';
import { useMotionBudget } from '../hooks/useMotionBudget';
import { useCountryName } from '../hooks/useCountryName';
import { catalogueNames, cityNodes, featuredCities, northSouthLinks } from '../../domain/explorerCities';
import { normalizePlaceName } from '@/src/shared/geo';
import { AnimatedConnections } from './AnimatedConnections';
import { CityConfirmDialog } from './CityConfirmDialog';
import { CityLayer } from './CityLayer';
import { CountryMarker } from './CountryMarker';
import { MapLandLayer } from './MapLandLayer';

interface Props {
  explorer: BalkanExplorer;
  revealed: boolean;
  /** On screen: the pulses and travelling lights run only then. */
  active: boolean;
  reduceMotion: boolean;
}

/** The dotted regional map: land, coverage links, and a marker button per country. */
export const BalkanMap: React.FC<Props> = ({ explorer, revealed, active, reduceMotion }) => {
  const { t } = useTranslation('home');
  const nameOf = useCountryName();
  const maskId = useId().replace(/:/g, '');
  const view = useAnimatedView(explorer.view, reduceMotion);

  const anchors = useMemo(() => {
    const out: Record<string, Point> = {};
    for (const c of explorer.countries) { const g = countryGeometry(c.code); if (g) out[c.code] = g.anchor; }
    return out;
  }, [explorer.countries]);
  const hub = anchors[HUB_COUNTRY_CODE] ?? { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 };
  const focusKey = explorer.hoveredKey ?? explorer.selected?.key ?? null;
  const focusCode = explorer.countries.find((c) => c.key === focusKey)?.code ?? null;
  const awake = useMotionBudget(active, reduceMotion, `${explorer.selected?.key ?? ''}|${explorer.askedCity ?? ''}`);
  const calm = !awake;
  const k = explorer.view.w / MAP_WIDTH;

  const [hoveredCity, setHoveredCity] = useState<string | null>(null);
  const { selected, stats } = explorer;
  const cities = useMemo(() => {
    if (!selected) return null;
    const counts = new Map<string, number>();
    if (stats.status === 'ready') for (const c of stats.byCode[selected.code]?.cities ?? []) counts.set(normalizePlaceName(c.name), c.count);
    const nodes = cityNodes(selected.name, counts);
    return { nodes, links: northSouthLinks(featuredCities(nodes, catalogueNames(selected.name))) };
  }, [selected, stats]);

  return (
    <div className="relative">
    <div
      className="relative w-full overflow-hidden bx-map-blend aspect-[1000/1108] lg:aspect-[1000/667]"
      style={{ touchAction: 'pan-y' }}
    >
      <motion.svg
        viewBox={view.viewBox} className="absolute inset-0 h-full w-full" role="img" aria-label={t('explorer.mapLabel', 'Map of the ten Balkan countries BalkanEstate covers')}
        preserveAspectRatio="xMidYMid meet" focusable="false"
      >
        <MapLandLayer
          countries={explorer.countries} selectedKey={explorer.selected?.key ?? null} hoveredKey={explorer.hoveredKey}
          revealFrom={hub} revealed={revealed} reduceMotion={reduceMotion} maskId={maskId} k={k}
          onHover={explorer.setHoveredKey} onSelect={explorer.selectCountry}
        />
        <AnimatedConnections anchors={anchors} focusCode={focusCode} drawn={revealed} travelling={!calm} reduceMotion={reduceMotion} k={k} />
        {cities && (
          <CityLayer key={selected?.key} nodes={cities.nodes} links={cities.links} selectedCity={explorer.askedCity ?? explorer.filters.city} hoveredCity={hoveredCity}
            travelling={!calm} reduceMotion={reduceMotion} k={k} onHover={setHoveredCity} onSelect={explorer.askCity} />
        )}
      </motion.svg>
      {explorer.countries.map((c, i) => anchors[c.code] && (
        <CountryMarker
          key={c.key} country={c} name={nameOf(c)} anchor={anchors[c.code]} view={view} stats={explorer.stats}
          selected={explorer.selected?.key === c.key} hovered={explorer.hoveredKey === c.key} index={i}
          revealed={revealed} pulse={!calm && explorer.selected?.key === c.key} reduceMotion={reduceMotion}
          tooltipLabel={t('explorer.properties', 'Properties')} onHover={explorer.setHoveredKey} onSelect={explorer.selectCountry}
        />
      ))}
    </div>
    {explorer.selected && explorer.askedCity && (
      <CityConfirmDialog
        city={explorer.askedCity} country={nameOf(explorer.selected)} listings={cities?.nodes.find((n) => n.name === explorer.askedCity)?.listings ?? 0}
        reduceMotion={reduceMotion} onConfirm={explorer.confirmCity} onCancel={explorer.dismissCity}
      />
    )}
    {explorer.selected && (
      <button
        type="button" onClick={explorer.reset}
        className="absolute right-3 top-3 z-10 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--bx-border)] bg-[var(--bx-surface-strong)] px-4 text-sm font-semibold text-[var(--bx-accent-ink)] shadow-[var(--bx-shadow)] backdrop-blur-xl outline-none transition hover:bg-white focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)]"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>
        {t('explorer.reset', 'Reset map view')}
      </button>
    )}
    </div>
  );
};
