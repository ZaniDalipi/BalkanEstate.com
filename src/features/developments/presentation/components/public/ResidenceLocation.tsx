import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import type { Development } from '../../../domain/types';
import { mapsSearchHref } from '../../../domain/builderLinks';
import { ACCENT } from './story/AccentTitle';
import { SectionIntro } from './story/SectionIntro';
import { NearbyList } from './story/profile/NearbyList';

const Map3DBuildings = lazy(() => import('@/features/map/Map3DBuildings.lazy'));

interface ResidenceLocationProps {
  development: Development;
  /** Chapter number in the page, e.g. "06". */
  index?: string;
}

/** Mount the heavy WebGL map only once it is close to the viewport. */
function useNearViewport<T extends HTMLElement>(ref: React.RefObject<T | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near) return;
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: '500px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, near]);
  return near;
}

/**
 * Location section for the public residence page: an interactive 3D map of the
 * development's surroundings, reusing the app's property map. Renders nothing
 * when the development has no coordinates. The map is lazy-loaded and only
 * mounts near the viewport, so it never costs visitors who don't scroll to it.
 */
export const ResidenceLocation: React.FC<ResidenceLocationProps> = ({ development, index }) => {
  const { t } = useTranslation('developments');
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearViewport(ref);

  const hasCoords =
    development.lat != null &&
    development.lng != null &&
    !Number.isNaN(development.lat) &&
    !Number.isNaN(development.lng);

  const nearby = development.nearby ?? [];
  if (!hasCoords && nearby.length === 0) return null;

  const address = [development.address, development.city, development.country].filter(Boolean).join(', ');
  const heightClassName = 'h-[420px] sm:h-[520px]';

  return (
    <section id="location" aria-labelledby="location-heading" className="scroll-mt-24 py-16 sm:py-24">
      <SectionIntro
        index={index}
        eyebrow={t('detail.location', 'Location')}
        title={t('story.location.title', { accent: ACCENT, defaultValue: 'Life in {{accent}}' })}
        accent={development.municipality || development.city}
        titleId="location-heading"
      />
      {address && (
        <a
          href={mapsSearchHref(address)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-700 underline-offset-4 hover:text-primary hover:underline"
        >
          <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
          {address}
        </a>
      )}
      <div className={nearby.length && hasCoords ? 'mt-8 grid gap-6 lg:grid-cols-12' : 'mt-8'}>
        {hasCoords && (
          <div className={nearby.length ? 'lg:col-span-8' : undefined}>
            <div ref={ref} className="overflow-hidden rounded-[28px] border border-slate-200 shadow-[0_30px_60px_-40px_rgba(15,23,42,0.5)]">
              {near ? (
                <Suspense
                  fallback={<div className={`${heightClassName} animate-pulse bg-muted`} aria-hidden="true" />}
                >
                  <Map3DBuildings
                    lat={development.lat as number}
                    lng={development.lng as number}
                    address={address}
                    title={development.name}
                    heightClassName={heightClassName}
                    zoom={16}
                    pitch={55}
                    bearing={-18}
                  />
                </Suspense>
              ) : (
                <div className={`${heightClassName} bg-muted`} aria-hidden="true" />
              )}
            </div>
          </div>
        )}
        {nearby.length > 0 && (
          <div className={hasCoords ? 'lg:col-span-4' : 'max-w-xl'}>
            <NearbyList places={nearby} />
          </div>
        )}
      </div>
    </section>
  );
};
