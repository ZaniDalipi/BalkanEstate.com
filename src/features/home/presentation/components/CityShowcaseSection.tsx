import React, { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ElasticGallery,
    type ElasticGalleryAction,
    type ElasticGalleryItem,
} from '@/src/features/home/presentation/components/effects/elastic-gallery';
import { CITY_SHOWCASE_MAX_PANELS } from '@/src/shared/constants/app.constants';
import { useShowcaseCities } from '../hooks/useShowcaseCities';
import { pickShowcaseCities } from '../../domain/pickShowcaseCities';
import { toGalleryItem } from './city-showcase/galleryItems';
import { GallerySkeleton } from './city-showcase/GallerySkeleton';

interface CityShowcaseSectionProps {
    onNavigate: (path: string) => void;
}

/**
 * Home-page city gallery.
 *
 * Every panel comes from the `city-showcase` collection — the city name, the
 * photo and the search it runs are all admin-curated, and there is no built-in
 * list behind it. That is deliberate: two sources for one section is how a
 * change made in the admin ends up invisible on the home page. The consequence
 * is that an empty or failed load renders nothing at all, which is the honest
 * outcome — an empty gallery frame says less than no section.
 */
const CityShowcaseSection: React.FC<CityShowcaseSectionProps> = ({ onNavigate }) => {
    const { t } = useTranslation(['home']);
    const { cities, isLoading, isError } = useShowcaseCities();

    /*
     * A fresh draw per mount, not per render: the memo below would otherwise
     * reshuffle the panels on every parent re-render and the gallery would
     * reorder itself under the visitor's pointer. Holding the draw in a memo
     * keyed on the fetched list pins it for as long as that list is the same
     * one — a new visit, or a curated change, deals again.
     */
    const shown = useMemo(
        () => pickShowcaseCities(cities, CITY_SHOWCASE_MAX_PANELS),
        [cities],
    );

    const items = useMemo<ElasticGalleryItem[]>(
        () =>
            shown.map(city =>
                toGalleryItem(
                    city,
                    t('home:cityGallery.imageAlt', 'Property in {{city}}, {{country}}', {
                        city: city.city,
                        country: city.country,
                    }),
                ),
            ),
        [shown, t],
    );

    /*
     * `searchQuery` rather than the display name: the two differ whenever an
     * admin labels a panel one way ("Coastal Montenegro") and searches another
     * ("Budva"). Only `q` is sent — both pages normalise a `country` param
     * against their own list of country keys, and a free-text country from the
     * admin that misses that list would filter every result away.
     */
    const openFor = useCallback(
        (item: ElasticGalleryItem, view: 'search' | 'rentals', path: string) => {
            const city = shown.find(c => c.id === item.id);
            if (!city) return;
            onNavigate(`${path}?q=${encodeURIComponent(city.searchQuery)}`);
        },
        [shown, onNavigate],
    );

    /** Buy and rent are separate pages, so the panel offers both rather than
     *  dropping the visitor on one and making them switch. Buy is also the
     *  panel's own click target (see `defaultActionId` below) — it is the
     *  larger side of the site and the one the hero opens on, so a visitor who
     *  clicks the photo rather than a button lands where the rest of the page
     *  already pointed them. Rent stays a button because that is its only way
     *  in. */
    const actions = useMemo<ElasticGalleryAction[]>(
        () => [
            {
                id: 'buy',
                label: t('home:cityGallery.buy', 'Buy'),
                onSelect: item => openFor(item, 'search', '/search'),
            },
            {
                id: 'rent',
                label: t('home:cityGallery.rent', 'Rent'),
                variant: 'secondary',
                onSelect: item => openFor(item, 'rentals', '/rent'),
            },
        ],
        [openFor, t],
    );

    // Nothing curated, or the list could not be loaded: no section. React Query
    // owns the retry, so a transient failure recovers without help from here.
    if (!isLoading && (isError || items.length === 0)) return null;

    /*
     * No heading of its own. The gallery is rendered inside the hero, right
     * under its buttons, and a second heading there would compete with the
     * hero's own. The group still carries an accessible name — see `label`
     * below — so it is announced without anything being drawn.
     */
    return (
        <section className="mt-6 sm:mt-8">
            {isLoading ? (
                <GallerySkeleton />
            ) : (
                <ElasticGallery
                    items={items}
                    label={t('home:cityGallery.title', 'Explore Balkan Cities')}
                    actions={actions}
                    defaultActionId="buy"
                    /* The gallery sits inside the hero, so these photos are the
                       first thing on the page and usually its largest paint.
                       Lazy loading them — the gallery's own default, right for a
                       gallery further down a page — held them behind layout and
                       behind every other request the page makes. */
                    priority
                />
            )}
        </section>
    );
};

export default CityShowcaseSection;
