import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { countryGeometry } from '../../data/balkanMap';
import { HUB_COUNTRY_CODE } from '../../domain/explorerCountries';
import type { Point } from '../../domain/mapProjection';
import { MAP_HEIGHT, MAP_WIDTH } from '../../domain/mapProjection';
import type { BalkanExplorer } from '../hooks/useBalkanExplorer';
import { useAnimatedView } from '../hooks/useAnimatedView';
import { useMapCamera } from '../hooks/useMapCamera';
import { useMapGestures } from '../hooks/useMapGestures';
import { MIN_VIEW_WIDTH, maxViewWidth } from '../../domain/mapCamera';
import { useMotionBudget } from '../hooks/useMotionBudget';
import { useCountryName } from '../hooks/useCountryName';
import { catalogueNames, cityNodes, featuredCities, northSouthLinks } from '../../domain/explorerCities';
import { normalizePlaceName } from '@/src/shared/geo';
import { AnimatedConnections } from './AnimatedConnections';
import { CityConfirmDialog } from './CityConfirmDialog';
import { CityLayer } from './CityLayer';
import { CountryMarker } from './CountryMarker';
import { MapControls } from './MapControls';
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
  const camera = useMapCamera(explorer.view);
  const view = useAnimatedView(camera.view, reduceMotion, camera.instant);
  const frameRef = useRef<HTMLDivElement>(null);
  const gestures = useMapGestures(frameRef, camera);
  const { clear: clearCamera } = camera;
  const { reset: resetExplorer } = explorer;
  const reset = useCallback(() => { clearCamera(); resetExplorer(); }, [clearCamera, resetExplorer]);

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
  const k = camera.view.w / MAP_WIDTH;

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
      ref={frameRef} {...gestures}
      className="relative w-full overflow-hidden bx-map-blend aspect-[1000/1108] lg:aspect-[1000/667]"
      style={{ touchAction: camera.zoomedIn ? 'none' : 'pan-y', cursor: camera.canPan ? 'grab' : undefined }}
    >
      <motion.svg
        viewBox={view.viewBox} className="absolute inset-0 h-full w-full" role="group" aria-label={t('explorer.mapLabel', 'Map of the ten Balkan countries BalkanEstate covers')}
        preserveAspectRatio="xMidYMid meet" focusable="false"
      >
        {/* Pointer-only: the country chips and the search are the keyboard and screen-reader route to the same choices. */}
        <g aria-hidden="true">
          <MapLandLayer
            countries={explorer.countries} selectedKey={explorer.selected?.key ?? null} hoveredKey={explorer.hoveredKey}
            revealFrom={hub} revealed={revealed} reduceMotion={reduceMotion} maskId={maskId} k={k}
            onHover={explorer.setHoveredKey} onSelect={explorer.selectCountry}
          />
        </g>
        <AnimatedConnections anchors={anchors} focusCode={focusCode} zoomed={!!selected} drawn={revealed} travelling={!calm} reduceMotion={reduceMotion} k={k} />
        {cities && selected && (
          <CityLayer key={selected?.key} nodes={cities.nodes} links={cities.links} country={nameOf(selected)} selectedCity={explorer.askedCity ?? explorer.filters.city} hoveredCity={hoveredCity}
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
        city={explorer.askedCity} country={nameOf(explorer.selected)} countryCode={explorer.selected.code} deal={explorer.filters.deal} listings={cities?.nodes.find((n) => n.name === explorer.askedCity)?.listings ?? 0}
        reduceMotion={reduceMotion} onConfirm={explorer.confirmCity} onCancel={explorer.dismissCity}
      />
    )}
    <MapControls
      canReset={!!explorer.selected || camera.moved} canZoomIn={camera.view.w > MIN_VIEW_WIDTH + 0.5}
      canZoomOut={camera.view.w < maxViewWidth(camera.view.w / camera.view.h) - 0.5}
      onReset={reset} onZoomIn={camera.zoomIn} onZoomOut={camera.zoomOut}
    />
    </div>
  );
};
