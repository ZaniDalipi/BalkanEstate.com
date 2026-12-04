import React from 'react';

/** Three placeholder cards shaped like an agent or agency card. */
const CardSkeletons: React.FC<{ logoShape: 'rounded-full' | 'rounded-xl' }> = ({ logoShape }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
    {Array.from({ length: 3 }).map((_, index) => (
      <div key={index} className="bg-white rounded-xl shadow-md p-6 animate-pulse">
        <div className="flex items-start gap-4">
          <div className={`w-16 h-16 bg-gray-200 ${logoShape}`} />
          <div className="flex-1">
            <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-4 bg-gray-200 rounded w-1/2" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export default CardSkeletons;
