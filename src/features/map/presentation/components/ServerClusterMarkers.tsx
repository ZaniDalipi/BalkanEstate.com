import React, { useMemo } from 'react';
import L from 'leaflet';
import { Marker, useMap } from 'react-leaflet';
import type { MapCluster } from '@/src/shared/geo/mapCluster';
import { useClusterLabel } from '../hooks/useClusterLabel';
import { createClusterBubble, playActivationFeedback } from '../dom/clusterZoom';
import { clusterKey, clusterTarget } from '../../domain/serverClusters';

const FLIGHT_SECONDS = 0.8;

const ClusterMarker: React.FC<{ cluster: MapCluster }> = ({ cluster }) => {
  const map = useMap();
  const getLabel = useClusterLabel();
  const { icon, bubble } = useMemo(() => {
    const element = createClusterBubble(cluster.count, getLabel(cluster.count));
    const size = parseInt(element.style.width, 10);
    return { bubble: element, icon: L.divIcon({ html: element, className: '', iconSize: [size, size] }) };
  }, [cluster.count, getLabel]);

  const open = () => {
    playActivationFeedback(bubble);
    const { x: width, y: height } = map.getSize();
    const { center, zoom } = clusterTarget(cluster, { width, height }, map.getZoom());
    const animate = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    map.flyTo([center.lat, center.lng], zoom, { animate, duration: FLIGHT_SECONDS });
  };

  return (
    <Marker
      position={[cluster.lat, cluster.lng]}
      icon={icon}
      // The bubble inside is the button; a second tab stop around it would do nothing.
      keyboard={false}
      // Over ordinary pins, under promoted ones (1000).
      zIndexOffset={500}
      eventHandlers={{ click: open }}
    />
  );
};

/** The server's counts on the Leaflet map; a tap flies to the listings counted. */
const ServerClusterMarkers: React.FC<{ clusters?: readonly MapCluster[] }> = ({ clusters = [] }) => (
  <>{clusters.map((cluster) => <ClusterMarker key={clusterKey(cluster)} cluster={cluster} />)}</>
);

export default ServerClusterMarkers;
