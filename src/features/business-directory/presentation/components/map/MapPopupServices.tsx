import React from 'react';

/** The first three services of a listing, then "+N" for the rest; nothing when it lists none. */
const MapPopupServices: React.FC<{ services: string[] }> = ({ services }) => {
  if (services.length === 0) return null;
  return (
    <div className="px-3 pb-2">
      <div className="flex flex-wrap gap-1">
        {services.slice(0, 3).map(s => (
          <span key={s} className="px-2 py-0.5 bg-primary/5 text-primary rounded text-[10px] font-medium border border-primary/10">
            {s}
          </span>
        ))}
        {services.length > 3 && (
          <span className="px-2 py-0.5 bg-neutral-100 text-neutral-500 rounded text-[10px] font-medium">
            +{services.length - 3}
          </span>
        )}
      </div>
    </div>
  );
};

export default MapPopupServices;
