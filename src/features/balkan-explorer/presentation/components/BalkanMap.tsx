import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { countryGeometry } from '../../data/balkanMap';
import { HUB_COUNTRY_CODE } from '../../domain/explorerCountries';
import type { Point } from '../../domain/mapProjection';
import { MAP_HEIGHT, MAP_WIDTH } from '../../domain/mapProjection';
import type { BalkanExplorer } from '../hooks/useBalkanExplorer';
import { useMapCamera } from '../hooks/useMapCamera';
import { useMapGestures } from '../hooks/useMapGestures';
import { useMapView } from '../hooks/useMapView';
import { MIN_VIEW_WIDTH, maxViewWidth } from '../../domain/mapCamera';
import { useMotionBudget } from '../hooks/useMotionBudget';
import { useCountryName } from '../hooks/useCountryName';
import { catalogueNames, cityNodes, featuredCities, northSouthLinks } from '../../domain/explorerCities';
import { normalizePlaceName } from '@/src/shared/geo';
import { AnimatedConnections } from './AnimatedConnections';
import { LinkLights } from './LinkLights';
import { coverageArcs } from '../../domain/coverageArcs';
import { CityConfirmDialog } from './CityConfirmDialog';
import { CityLayer } from './CityLayer';
import { CountryMarker } from './CountryMarker';
import { MapControls } from './MapControls';
import { MapLandLayer } from './MapLandLayer';

/** One drawing of the map, filling the frame, on its own compositor layer, moved and scaled from its top-left corner. */
const LAYER = 'absolute inset-0 h-full w-full will-change-transform';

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
  const mapView = useMapView(camera.view, reduceMotion, camera.instant);
  const frameRef = useRef<HTMLDivElement>(null);
  const gestures = useMapGestures(frameRef, camera, mapView);
  const { drawn } = mapView;
  const viewBox = `${drawn.x} ${drawn.y} ${drawn.w} ${drawn.h}`;
  const { clear: clearCamera } = camera;
  const { reset: resetExplorer } = explorer;
  const reset = useCallback(() => { clearCamera(); resetExplorer(); }, [clearCamera, resetExplorer]);

  const anchors = useMemo(() => {
    const out: Record<string, Point> = {};
    for (const c of explorer.countries) { const g = countryGeometry(c.code); if (g) out[c.code] = g.anchor; }
    return out;
  }, [explorer.countries]);
  const arcs = useMemo(() => coverageArcs(anchors), [anchors]);
  const hub = anchors[HUB_COUNTRY_CODE] ?? { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 };
  const focusKey = explorer.hoveredKey ?? explorer.selected?.key ?? null;
  const focusCode = explorer.countries.find((c) => c.key === focusKey)?.code ?? null;
  const awake = useMotionBudget(active, reduceMotion, `${explorer.selected?.key ?? ''}|${explorer.askedCity ?? ''}`);
  const calm = !awake;
  const k = drawn.w / MAP_WIDTH;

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
      {/* Three drawings, each on its own GPU layer: the land (thousands of dots, redrawn only when the drawn
          view or the emphasis changes), the links and cities, and the travelling lights (the only layer that
          repaints every animation frame, and only while they run). Between redraws the camera moves and
          scales them as pictures (useMapView). */}
      <svg
        ref={mapView.layer} viewBox={viewBox} className={LAYER}
        preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden="true"
      >
        {/* Pointer-only: the country chips and the search are the keyboard and screen-reader route to the same choices. */}
        <MapLandLayer
          countries={explorer.countries} selectedKey={explorer.selected?.key ?? null} hoveredKey={explorer.hoveredKey}
          revealFrom={hub} revealed={revealed} reduceMotion={reduceMotion} maskId={maskId} k={k}
          onHover={explorer.setHoveredKey} onSelect={explorer.selectCountry}
        />
      </svg>
      <svg
        ref={mapView.layer} viewBox={viewBox} className={`${LAYER} pointer-events-none`}
        role="group" aria-label={t('explorer.mapLabel', 'Map of the ten Balkan countries BalkanEstate covers')}
        preserveAspectRatio="xMidYMid meet" focusable="false"
      >
        <AnimatedConnections arcs={arcs} focusCode={focusCode} zoomed={!!selected} drawn={revealed} reduceMotion={reduceMotion} k={k} />
        {cities && selected && (
          <CityLayer key={selected?.key} nodes={cities.nodes} links={cities.links} country={nameOf(selected)} selectedCity={explorer.askedCity ?? explorer.filters.city} hoveredCity={hoveredCity}
            reduceMotion={reduceMotion} k={k} onHover={setHoveredCity} onSelect={explorer.askCity} />
        )}
      </svg>
      {!calm && revealed && (
        <svg ref={mapView.layer} viewBox={viewBox} className={`${LAYER} pointer-events-none`} preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden="true">
          <LinkLights arcs={arcs} focusCode={focusCode} cityLinks={cities?.links} k={k} />
        </svg>
      )}
      {explorer.countries.map((c, i) => anchors[c.code] && (
        <CountryMarker
          key={c.key} country={c} name={nameOf(c)} anchor={anchors[c.code]} view={mapView.live} stats={explorer.stats}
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
