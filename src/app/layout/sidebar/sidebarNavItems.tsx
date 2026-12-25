import React from 'react';
import type { TFunction } from 'i18next';
import type { AppView } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import { NavImage } from './NavImage';

/**
 * The drawer's main entries, plus the admin panel for admins. Luxury villas
 * are their own curated market (for rent or for sale), so that entry is
 * always there.
 */
export function sidebarNavItems(t: TFunction, role: string | undefined) {
  const baseNavItems = [
    { view: 'home' as AppView, label: t('nav:home'), icon: <NavImage name="home" /> },
    { view: 'search' as AppView, label: t('nav:search'), icon: <NavImage name="buy" /> },
    { view: 'rentals' as AppView, label: t('nav:rentals'), icon: <NavImage name="rent" /> },
    { view: 'villas' as AppView, label: t('nav:villas'), icon: <NavImage name="villas" /> },
    { view: 'explore-cities' as AppView, label: t('nav:exploreCities'), icon: <NavImage name="explore" /> },
    { view: 'saved-searches' as AppView, label: t('nav:savedSearches'), icon: <NavImage name="saved-searches" /> },
    { view: 'saved-properties' as AppView, label: t('nav:savedProperties'), icon: <NavImage name="saved" /> },
    { view: 'agents' as AppView, label: t('nav:topAgents'), icon: <NavImage name="agents" /> },
    { view: 'agencies' as AppView, label: t('nav:agencies'), icon: <NavImage name="agencies" /> },
    { view: 'business-directory' as AppView, label: t('nav:businessDirectory'), icon: <NavImage name="business" /> },
    { view: 'developments' as AppView, label: t('nav:developments', 'Residences'), icon: <SoftIcon name="building" className="nav-dock-icon w-7 h-7 max-w-none -m-1" /> },
    { view: 'how-it-works' as AppView, label: t('nav:howItWorks'), icon: <NavImage name="how-it-works" /> },
    { view: 'blog' as AppView, label: t('nav:blog', 'Blog & Articles'), icon: <NavImage name="blog" /> },
  ];

  return role === 'admin' || role === 'super_admin'
    ? [...baseNavItems, { view: 'admin' as AppView, label: t('nav:adminPanel'), icon: <SoftIcon name="shield" className="nav-dock-icon w-7 h-7 max-w-none -m-1" /> }]
    : baseNavItems;
}
