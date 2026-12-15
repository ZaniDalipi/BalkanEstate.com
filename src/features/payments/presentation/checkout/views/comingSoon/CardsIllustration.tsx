import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';

/** Two payment cards, drawn in CSS. */
const CardsIllustration: React.FC = () => {
  return (
    <div className="relative mx-auto mb-4 w-48 h-32 sm:w-56 sm:h-36">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-indigo-100 rounded-2xl"></div>
      <div className="absolute top-4 left-1/2 -translate-x-1/2 w-36 h-22 sm:w-44 sm:h-26">
        {/* Credit card illustration */}
        <div className="relative">
          <div className="w-36 sm:w-44 h-[88px] sm:h-[100px] bg-gradient-to-br from-primary to-indigo-600 rounded-xl shadow-lg transform -rotate-6 absolute top-0 left-0">
            <div className="p-3 sm:p-4">
              <div className="flex justify-between items-start mb-3 sm:mb-4">
                <div className="w-8 h-5 sm:w-10 sm:h-6 bg-amber-400 rounded-sm"></div>
                <div className="flex gap-0.5">
                  <div className="w-3 h-3 sm:w-4 sm:h-4 bg-white/30 rounded-full"></div>
                  <div className="w-3 h-3 sm:w-4 sm:h-4 bg-white/20 rounded-full -ml-1.5 sm:-ml-2"></div>
                </div>
              </div>
              <div className="flex gap-1.5 sm:gap-2 mb-2 sm:mb-3">
                <div className="h-1.5 w-6 sm:w-8 bg-white/30 rounded"></div>
                <div className="h-1.5 w-6 sm:w-8 bg-white/30 rounded"></div>
                <div className="h-1.5 w-6 sm:w-8 bg-white/30 rounded"></div>
                <div className="h-1.5 w-6 sm:w-8 bg-white/30 rounded"></div>
              </div>
              <div className="h-1.5 w-16 sm:w-20 bg-white/20 rounded"></div>
            </div>
          </div>
          <div className="w-36 sm:w-44 h-[88px] sm:h-[100px] bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl shadow-lg transform rotate-6 absolute top-2 left-2">
            <div className="p-3 sm:p-4">
              <div className="flex justify-between items-start mb-3 sm:mb-4">
                <div className="w-8 h-5 sm:w-10 sm:h-6 bg-amber-300 rounded-sm"></div>
                <SoftIcon name="lightbulb" className="w-5 h-5 sm:w-6 sm:h-6 opacity-70" />
              </div>
              <div className="flex gap-1.5 sm:gap-2 mb-2 sm:mb-3">
                <div className="h-1.5 w-6 sm:w-8 bg-white/30 rounded"></div>
                <div className="h-1.5 w-6 sm:w-8 bg-white/30 rounded"></div>
                <div className="h-1.5 w-6 sm:w-8 bg-white/30 rounded"></div>
                <div className="h-1.5 w-6 sm:w-8 bg-white/30 rounded"></div>
              </div>
              <div className="h-1.5 w-16 sm:w-20 bg-white/20 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CardsIllustration;
