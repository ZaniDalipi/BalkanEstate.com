import React, { memo, useMemo } from 'react';
import { usePagedResults } from '../../hooks/property-list/usePagedResults';
import { useCardEntrance } from '../../hooks/property-list/useCardEntrance';
import PropertyListDesktop from './PropertyListDesktop';
import PropertyListPhone from './PropertyListPhone';
import type { PropertyListProps } from './propertyListProps';

export type { PropertyListProps } from './propertyListProps';

/**
 * The search column: the form (or AI search) and the paged results.
 *
 * Everything arrives as props rather than from `useAppContext()`, so the list
 * does not re-render when unrelated context state (e.g. saved homes) changes.
 */
const PropertyList = memo<PropertyListProps>((props) => {
  const { properties, filters, initialVisibleCount, onVisibleCountChange } = props;

  // Paging starts over only when the filter criteria change, NOT on every map
  // move (which only changes the properties array). Memoized so JSON.stringify
  // runs only when the filters object changes.
  const filtersKey = useMemo(() => JSON.stringify(filters), [filters]);
  const paged = usePagedResults(properties.length, filtersKey, initialVisibleCount, onVisibleCountChange);
  const entrance = useCardEntrance(filtersKey);
  const paging = { ...paged, ...entrance };

  return props.isMobile
    ? <PropertyListPhone props={props} paging={paging} />
    : <PropertyListDesktop props={props} paging={paging} />;
});

PropertyList.displayName = 'PropertyList';

export default PropertyList;
