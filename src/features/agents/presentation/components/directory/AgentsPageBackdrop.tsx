import React from 'react';
import { AbstractBlob, Decorative3DStyles, GlossyPill, RealEstateOrb } from '@/components/shared/Decorative3D';
import { AGENTS_PAGE_CSS } from './agentsPageCss';

/** The agents page's decorative background (orbs with real-estate icons, soft glows) and its styles. */
const AgentsPageBackdrop: React.FC = () => (
  <>
    <Decorative3DStyles />
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {/* Top right - House icon */}
      <div className="absolute -top-10 right-[8%] opacity-30 hidden lg:block">
        <RealEstateOrb size="xl" color="cyan" icon="house" />
      </div>
      {/* Left side - Key icon */}
      <div className="absolute bottom-[35%] -left-10 opacity-25 hidden lg:block">
        <RealEstateOrb size="lg" color="blue" icon="key" animate={false} />
      </div>
      {/* Abstract blob */}
      <div className="absolute top-[30%] left-[5%] opacity-15 hidden xl:block">
        <AbstractBlob variant={2} color="pink" />
      </div>
      {/* Right side pill */}
      <div className="absolute top-[45%] -right-6 opacity-25 hidden lg:block rotate-[-10deg]">
        <GlossyPill orientation="vertical" size="lg" color="purple" />
      </div>
      {/* Building icon */}
      <div className="absolute bottom-[25%] right-[12%] opacity-30 hidden md:block">
        <RealEstateOrb size="md" color="purple" icon="building" />
      </div>
      {/* Map pin */}
      <div className="absolute top-[70%] left-[15%] opacity-25 hidden lg:block">
        <RealEstateOrb size="md" color="peach" icon="pin" />
      </div>
      {/* Heart home */}
      <div className="absolute bottom-[50%] right-[3%] opacity-20 hidden xl:block">
        <RealEstateOrb size="sm" color="pink" icon="heart" />
      </div>
      {/* Door icon */}
      <div className="absolute top-[15%] left-[12%] opacity-25 hidden lg:block">
        <RealEstateOrb size="sm" color="green" icon="door" />
      </div>
      {/* Gradient overlays */}
      <div className="absolute top-0 left-1/3 w-[450px] h-[450px] bg-gradient-to-br from-cyan-200/15 via-blue-200/10 to-transparent rounded-full blur-3xl animate-pulse-glow" />
      <div className="absolute bottom-0 right-1/3 w-[350px] h-[350px] bg-gradient-to-tl from-purple-200/15 via-pink-200/10 to-transparent rounded-full blur-3xl animate-pulse-glow" style={{ animationDelay: '2s' }} />
    </div>
    <style>{AGENTS_PAGE_CSS}</style>
  </>
);

export default AgentsPageBackdrop;
