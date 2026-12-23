import React from 'react';
import HeroTitle from './hero/HeroTitle';
import HeroSearchBox from './hero/HeroSearchBox';
import HeroActions from './hero/HeroActions';
import HeroStats from './hero/HeroStats';
import { usePlatformStats } from './hero/usePlatformStats';

interface HeroSectionProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  /**
   * Run the search. `focus` is where the map should open when the user picked
   * a specific place rather than typing free text.
   */
  onSearch: (query?: string, focus?: { lat: number; lng: number; zoom?: number } | null) => void;
  onNavigate: (path: string) => void;
  /**
   * Rendered directly under the Buy / Rent / List buttons, inside the hero's
   * own container. A slot rather than an import so the hero stays unaware of
   * whatever the home page decides to put there — today the city gallery.
   */
  belowActions?: React.ReactNode;
}

const HeroSection: React.FC<HeroSectionProps> = ({ searchQuery, onSearchChange, onSearch, onNavigate, belowActions }) => {
  const stats = usePlatformStats();
  return (
    <section className="relative overflow-hidden" style={{ background: 'linear-gradient(180deg, #f8fafc 0%, #ffffff 50%, #ffffff 100%)' }}>
      {/* Lightweight decorative background (no blur filters for better paint performance) */}
      <div style={{
        position: 'absolute', top: '-80px', right: '-60px', width: '400px', height: '400px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 60%)', pointerEvents: 'none',
      }} />
      {/* Anchored to the top, not the bottom: the hero grows when its photo
          gallery loads, and a bottom-anchored blob moving with it was the
          largest layout shift on the home page (CLS ≈ 0.27 in Lighthouse). */}
      <div style={{
        position: 'absolute', top: '320px', left: '-80px', width: '350px', height: '350px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(139,92,246,0.04) 0%, transparent 60%)', pointerEvents: 'none',
      }} />

      {/* hero-top-pad rather than a plain pt-*: installed as a PWA there is no
          browser chrome above this, so the heading started directly under the
          status bar and behind the floating menu button. */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 hero-top-pad pb-16 sm:pb-28 landscape:pb-10 hero-stagger">
        <HeroTitle propertyCount={stats?.properties} />
        <HeroSearchBox searchQuery={searchQuery} onSearchChange={onSearchChange} onSearch={onSearch} />
        <HeroActions onNavigate={onNavigate} />
        {belowActions}
        <HeroStats stats={stats} />
      </div>
    </section>
  );
};

export default HeroSection;
