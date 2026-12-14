import React from 'react';

// Floating particle component
const FloatingParticle: React.FC<{ delay: number; size: 'sm' | 'md' | 'lg' }> = ({ delay, size }) => {
  const sizeClasses = {
    sm: 'w-1 h-1',
    md: 'w-1.5 h-1.5',
    lg: 'w-2 h-2',
  };

  return (
    <div
      className={`absolute ${sizeClasses[size]} rounded-full bg-gradient-to-r from-primary/40 to-purple-400/40 animate-float`}
      style={{
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        animationDelay: `${delay}s`,
        animationDuration: `${3 + Math.random() * 4}s`,
      }}
    />
  );
};

/** The page's soft background glow, floating particles and its keyframes. */
const AnalyticsBackdrop: React.FC = () => (
  <>
  {/* Animated background elements */}
  <div className="fixed inset-0 overflow-hidden pointer-events-none">
    <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-purple-200/30 via-blue-200/20 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
    <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-blue-200/20 via-purple-200/10 to-transparent rounded-full blur-3xl translate-y-1/3 -translate-x-1/4" />
    {/* Floating particles */}
    {[...Array(12)].map((_, i) => (
      <FloatingParticle key={i} delay={i * 0.5} size={i % 3 === 0 ? 'lg' : i % 2 === 0 ? 'md' : 'sm'} />
    ))}
  </div>

  {/* CSS for animations */}
  <style>{`
    @keyframes float {
      0%, 100% { transform: translateY(0px) translateX(0px); opacity: 0.4; }
      25% { transform: translateY(-20px) translateX(10px); opacity: 0.8; }
      50% { transform: translateY(-10px) translateX(-10px); opacity: 0.6; }
      75% { transform: translateY(-30px) translateX(5px); opacity: 0.9; }
    }
    .animate-float { animation: float 6s ease-in-out infinite; }
    @keyframes shimmer {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }
    .animate-shimmer {
      background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%);
      background-size: 200% 100%;
      animation: shimmer 2s infinite;
    }
    @keyframes pulse-glow {
      0%, 100% { opacity: 0.4; transform: scale(1); }
      50% { opacity: 0.7; transform: scale(1.05); }
    }
    .animate-pulse-glow { animation: pulse-glow 4s ease-in-out infinite; }
  `}</style>
  </>
);

export default AnalyticsBackdrop;
