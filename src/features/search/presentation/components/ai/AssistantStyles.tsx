import React from 'react';

/** The assistant's keyframes: voice waves, the orb's moods, message and chip entrances. */
const AssistantStyles = () => (
  <style>{`
        @keyframes voiceWave { 0%,100%{transform:scaleY(.25)} 50%{transform:scaleY(1)} }
        .anim-voice-wave { animation:voiceWave .55s ease-in-out infinite }
        @keyframes speakBar { 0%,100%{transform:scaleY(.3)} 50%{transform:scaleY(1)} }
        .anim-speak-bar { animation:speakBar .45s ease-in-out infinite }
        @keyframes orbFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        .anim-orb-float { animation:orbFloat 3s ease-in-out infinite }
        @keyframes orbGlow { 0%,100%{box-shadow:0 0 20px rgba(59,130,246,.3),0 0 60px rgba(139,92,246,.15)} 50%{box-shadow:0 0 30px rgba(59,130,246,.5),0 0 80px rgba(139,92,246,.25)} }
        .anim-orb-glow { animation:orbGlow 2.5s ease-in-out infinite }
        @keyframes orbListening { 0%,100%{transform:scale(1);box-shadow:0 0 20px rgba(239,68,68,.4)} 50%{transform:scale(1.08);box-shadow:0 0 40px rgba(239,68,68,.6),0 0 80px rgba(239,68,68,.2)} }
        .anim-orb-listening { animation:orbListening 1.2s ease-in-out infinite }
        @keyframes orbSpeaking { 0%,100%{transform:scale(1);box-shadow:0 0 20px rgba(59,130,246,.4)} 33%{transform:scale(1.05);box-shadow:0 0 35px rgba(139,92,246,.5)} 66%{transform:scale(.97);box-shadow:0 0 25px rgba(59,130,246,.5)} }
        .anim-orb-speaking { animation:orbSpeaking 1.5s ease-in-out infinite }
        @keyframes orbThinking { 0%{transform:scale(1) rotate(0)} 25%{transform:scale(1.03) rotate(2deg)} 50%{transform:scale(.97) rotate(-2deg)} 75%{transform:scale(1.02) rotate(1deg)} 100%{transform:scale(1) rotate(0)} }
        .anim-orb-thinking { animation:orbThinking 2s ease-in-out infinite }
        @keyframes gradShift { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }
        .anim-gradient-bg { background-size:200% 200%; animation:gradShift 6s ease infinite }
        @keyframes msgIn { from{opacity:0;transform:translateY(12px) scale(.97)} to{opacity:1;transform:translateY(0) scale(1)} }
        .anim-msg-in { animation:msgIn .35s cubic-bezier(.16,1,.3,1) forwards }
        @keyframes dotBounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
        .anim-dot-bounce { animation:dotBounce 1.2s ease-in-out infinite }
        @keyframes ringPulse { 0%{transform:scale(.8);opacity:.8} 100%{transform:scale(1.6);opacity:0} }
        .anim-ring-pulse { animation:ringPulse 1.5s ease-out infinite }
        @keyframes chipIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        .anim-chip-in { animation:chipIn .4s cubic-bezier(.16,1,.3,1) forwards }
        @keyframes shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
        .anim-shimmer { background:linear-gradient(90deg,transparent 0%,rgba(255,255,255,.08) 50%,transparent 100%); background-size:200% 100%; animation:shimmer 2s linear infinite }
    `}</style>
);

export default AssistantStyles;
