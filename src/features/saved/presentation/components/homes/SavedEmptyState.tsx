import React from 'react';
import { FloatingSphere } from '@/components/shared/Decorative3D';

type SphereColor = 'blue' | 'pink' | 'purple' | 'cyan' | 'peach';

interface Props {
  icon: React.ReactNode;
  /** Tailwind gradient stops for the icon circle, e.g. `from-pink-100 to-rose-100`. */
  tint: string;
  spheres: { large: SphereColor; small: SphereColor; largeOnRight?: boolean };
  title: string;
  text: string;
  action?: { label: string; onClick: () => void };
}

/** "Nothing saved yet" card with the two decorative spheres and an optional next step. */
const SavedEmptyState: React.FC<Props> = ({ icon, tint, spheres, title, text, action }) => (
  <div className="text-center py-16 px-4 bg-white rounded-2xl shadow-lg relative overflow-hidden">
    <div className="absolute inset-0 pointer-events-none opacity-40">
      <div className={`absolute top-4 ${spheres.largeOnRight ? 'right-8' : 'left-8'}`}>
        <FloatingSphere size="md" color={spheres.large} />
      </div>
      <div className={`absolute bottom-8 ${spheres.largeOnRight ? 'left-8' : 'right-8'}`}>
        <FloatingSphere size="sm" color={spheres.small} animate={false} />
      </div>
    </div>
    <div className="relative z-10">
      <div className={`w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br ${tint} flex items-center justify-center`}>
        {icon}
      </div>
      <h3 className="text-xl font-semibold text-neutral-800">{title}</h3>
      <p className="text-neutral-500 mt-2">{text}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="mt-6 px-6 py-3 bg-primary text-white font-bold rounded-lg shadow-md hover:bg-primary-dark transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  </div>
);

export default SavedEmptyState;
