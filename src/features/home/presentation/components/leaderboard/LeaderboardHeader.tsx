import React from 'react';
import { HomeEyebrow } from '../HomeEyebrow';

/** Eyebrow, title and subtitle above a podium. */
const LeaderboardHeader: React.FC<{ badge: string; title: string; subtitle: string }> = ({ badge, title, subtitle }) => (
  <div style={{ maxWidth: '72rem', margin: '0 auto', textAlign: 'center', marginBottom: '2rem', padding: '0 1rem' }}>
    <HomeEyebrow>{badge}</HomeEyebrow>
    <h2 style={{ fontSize: 'clamp(1.25rem, 4vw, 2.25rem)', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
      {title}
    </h2>
    <p style={{ fontSize: 'clamp(0.8rem, 2vw, 0.95rem)', color: '#64748b', maxWidth: '500px', margin: '0 auto' }}>
      {subtitle}
    </p>
  </div>
);

export default LeaderboardHeader;
