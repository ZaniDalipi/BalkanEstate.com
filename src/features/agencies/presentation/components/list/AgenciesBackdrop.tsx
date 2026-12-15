import React from 'react';
import { AbstractBlob, Decorative3DStyles, GlossyPill, RealEstateOrb } from '@/components/shared/Decorative3D';

/** The page's floating real-estate orbs and glows (decorative, behind the content). */
const AgenciesBackdrop: React.FC = () => (
  <>
    <Decorative3DStyles />
    {/* 3D Decorative Background Elements with Real Estate Icons */}
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {/* Top right - Building icon */}
      <div className="absolute -top-10 right-[5%] opacity-30 hidden lg:block">
        <RealEstateOrb size="xl" color="blue" icon="building" />
      </div>
      {/* Left side - House icon */}
      <div className="absolute bottom-[30%] -left-12 opacity-25 hidden lg:block">
        <RealEstateOrb size="lg" color="pink" icon="house" animate={false} />
      </div>
      {/* Abstract blob */}
      <div className="absolute top-[25%] left-[3%] opacity-15 hidden xl:block">
        <AbstractBlob variant={1} color="purple" />
      </div>
      {/* Right side pill */}
      <div className="absolute top-[50%] -right-8 opacity-25 hidden lg:block rotate-[15deg]">
        <GlossyPill orientation="vertical" size="lg" color="cyan" />
      </div>
      {/* Key icon */}
      <div className="absolute bottom-[20%] right-[15%] opacity-30 hidden md:block">
        <RealEstateOrb size="md" color="purple" icon="key" />
      </div>
      {/* Map pin */}
      <div className="absolute top-[60%] left-[10%] opacity-25 hidden lg:block">
        <RealEstateOrb size="sm" color="cyan" icon="pin" />
      </div>
      {/* Heart home */}
      <div className="absolute bottom-[45%] right-[3%] opacity-20 hidden xl:block">
        <RealEstateOrb size="md" color="peach" icon="heart" />
      </div>
      {/* Gradient overlays */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-gradient-to-br from-blue-200/15 via-purple-200/10 to-transparent rounded-full blur-3xl animate-pulse-glow" />
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-gradient-to-tl from-pink-200/10 via-rose-200/5 to-transparent rounded-full blur-3xl animate-pulse-glow" style={{ animationDelay: '2s' }} />
    </div>
  </>
);

export default AgenciesBackdrop;
