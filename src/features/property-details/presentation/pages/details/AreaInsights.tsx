import React from 'react';
import type { Property } from '@/src/shared/types';
import { QueryErrorBoundary } from '@/src/app/components';
import { NeighborhoodInsights } from '@/src/features/property-details/presentation/components/listing';
import AirQualityCard from '../../components/area-insights/AirQualityCard';
import NoiseCard from '../../components/area-insights/NoiseCard';
import TrafficCard from '../../components/area-insights/TrafficCard';

/** The neighbourhood: nearby places, then air quality, noise and traffic, each on its own. */
const AreaInsights: React.FC<{ property: Property }> = ({ property }) => (
  <>
    <NeighborhoodInsights lat={property.lat} lng={property.lng} address={property.address} city={property.city} country={property.country} />
    <div className="mt-4 sm:mt-6 space-y-4 sm:space-y-6">
      <QueryErrorBoundary>
        <AirQualityCard propertyId={property.id} />
      </QueryErrorBoundary>
      <QueryErrorBoundary>
        <NoiseCard propertyId={property.id} />
      </QueryErrorBoundary>
      <QueryErrorBoundary>
        <TrafficCard propertyId={property.id} lat={property.lat} lng={property.lng} />
      </QueryErrorBoundary>
    </div>
  </>
);

export default AreaInsights;
