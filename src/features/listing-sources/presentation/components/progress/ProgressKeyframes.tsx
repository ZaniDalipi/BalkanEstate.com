import React from 'react';

/** The progress window's animations (radar, scan line, pulses). */
const ProgressKeyframes: React.FC = () => (
  <style>{`
    @keyframes radar-spin    { to { transform: rotate(360deg); } }
    @keyframes ring-expand   { 0% { transform: scale(0.4); opacity: 0.7; } 100% { transform: scale(2.2); opacity: 0; } }
    @keyframes pulse-glow    { 0%,100% { box-shadow: 0 0 0 0 rgba(16,185,129,0.25); } 50% { box-shadow: 0 0 0 10px rgba(16,185,129,0); } }
    @keyframes pulse-dot     { 0%,100% { opacity: 1; } 50% { opacity: 0.2; } }
    @keyframes scan-sweep    { 0% { left: -33%; } 100% { left: 110%; } }
    @keyframes shimmer       { 0% { transform: translateX(-100%); } 100% { transform: translateX(350%); } }
    @keyframes blink-cursor  { 0%,100% { opacity: 1; } 50% { opacity: 0; } }
    @keyframes slide-up-in   { from { transform: translateY(8px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    @keyframes pop-in        { from { transform: scale(0.5); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  `}</style>
);

export default ProgressKeyframes;
