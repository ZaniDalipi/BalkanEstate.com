import React, { useId, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { countryGeometry } from '../../data/balkanMap';
import { HUB_COUNTRY_CODE } from '../../domain/explorerCountries';
import type { Point } from '../../domain/mapProjection';
import { MAP_HEIGHT, MAP_WIDTH } from '../../domain/mapProjection';
import type { BalkanExplorer } from '../hooks/useBalkanExplorer';
import { useAnimatedView } from '../hooks/useAnimatedView';
import { useCountryName } from '../hooks/useCountryName';
import { AnimatedConnections } from './AnimatedConnections';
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
  const calm = reduceMotion || !active;

  return (
    <div
      className="relative w-full overflow-hidden rounded-[28px] border border-[var(--bx-border)] bg-[var(--bx-sea)] shadow-[var(--bx-shadow)]"
      style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}`, touchAction: 'pan-y' }}
    >
      <motion.svg
        viewBox={view.viewBox} className="absolute inset-0 h-full w-full" role="img" aria-label={t('explorer.mapLabel', 'Map of the ten Balkan countries BalkanEstate covers')}
        preserveAspectRatio="xMidYMid meet" focusable="false"
      >
        <MapLandLayer
          countries={explorer.countries} selectedKey={explorer.selected?.key ?? null} hoveredKey={explorer.hoveredKey}
          revealFrom={hub} revealed={revealed} reduceMotion={reduceMotion} maskId={maskId}
          onHover={explorer.setHoveredKey} onSelect={explorer.selectCountry}
        />
        <AnimatedConnections anchors={anchors} focusCode={focusCode} drawn={revealed} travelling={!calm} reduceMotion={reduceMotion} />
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
  );
};
