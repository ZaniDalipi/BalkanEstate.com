import React from 'react';
import { MagnifyingGlassPlusIcon } from '@/src/shared/icons';

const PANEL_STYLE: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.55)',
  backdropFilter: 'blur(24px)',
  WebkitBackdropFilter: 'blur(24px)',
  boxShadow: '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 2px rgba(255,255,255,0.8)',
};

/** Frosted card with the search icon, a title and a line of text; children go below. */
const GlassPanel: React.FC<{ title: string; text: string; children?: React.ReactNode }> = ({ title, text, children }) => (
  <div className="text-center py-16 px-4 rounded-2xl border border-white/50 relative overflow-hidden" style={PANEL_STYLE}>
    <div className="relative z-10">
      <div
        className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center border border-white/60"
        style={{ background: 'rgba(255,255,255,0.6)', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
      >
        <MagnifyingGlassPlusIcon className="w-8 h-8 text-primary" />
      </div>
      <h3 className="text-xl font-semibold text-neutral-800">{title}</h3>
      <p className="text-neutral-500 mt-2">{text}</p>
      {children}
    </div>
  </div>
);

export default GlassPanel;
