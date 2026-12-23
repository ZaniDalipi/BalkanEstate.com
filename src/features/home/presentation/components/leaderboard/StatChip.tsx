import React from 'react';

/** "12 sold"-style figure on a podium card. */
const StatChip: React.FC<{ value: React.ReactNode; label: string; size: 'agent' | 'agency' }> = ({ value, label, size }) => {
  const agent = size === 'agent';
  return (
    <div style={{
      padding: agent ? '0.28rem 0.55rem' : '0.25rem 0.5rem',
      borderRadius: '8px',
      background: agent ? 'rgba(248,250,252,0.85)' : 'rgba(248,250,252,0.8)',
      border: agent ? '1px solid rgba(226,232,240,0.7)' : '1px solid rgba(226,232,240,0.6)',
    }}>
      <span style={{ fontSize: agent ? '0.78rem' : '0.8rem', fontWeight: 700, color: '#0f172a' }}>{value}</span>
      <span style={{ fontSize: agent ? '0.62rem' : '0.6rem', color: '#94a3b8', marginLeft: '3px' }}>{label}</span>
    </div>
  );
};

export default StatChip;
