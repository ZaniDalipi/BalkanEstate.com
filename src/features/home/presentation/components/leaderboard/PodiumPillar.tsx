import React from 'react';

interface PodiumPillarProps {
  height: number;
  maxWidth: string;
  background: string;
  border: string;
  label: string;
  labelSize: string;
  labelColor: string;
  lineColor: string;
}

/** The block a podium card stands on, with its faint place label and a lit top edge. */
const PodiumPillar: React.FC<PodiumPillarProps> = ({ height, maxWidth, background, border, label, labelSize, labelColor, lineColor }) => (
  <div style={{
    width: '100%', maxWidth, height: `${height}px`, background,
    borderRadius: '16px 16px 0 0', border: `1px solid ${border}`, borderBottom: 'none',
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start',
    paddingTop: '2.5rem', position: 'relative', overflow: 'hidden',
  }}>
    <span style={{ fontSize: labelSize, fontWeight: 900, color: labelColor, lineHeight: 1 }}>{label}</span>
    <div style={{
      position: 'absolute', top: 0, left: '10%', right: '10%', height: '2px',
      background: `linear-gradient(90deg, transparent, ${lineColor}, transparent)`,
    }} />
  </div>
);

export default PodiumPillar;
