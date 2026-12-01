import React from 'react';
import { useTranslation } from 'react-i18next';
import { usePublicUnit } from '../../../../hooks/useDevelopment';
import type { DevelopmentFloor, PublicUnit } from '../../../../types';
import { UnitMedia } from './UnitMedia';
import { UnitHeader } from './UnitHeader';
import { UnitSpecs } from './UnitSpecs';
import { UnitActions } from './UnitActions';
import { DrawerCompanions } from './DrawerCompanions';
import { useUnitDrawer } from '../../../../hooks/useUnitDrawer';
import { TourButton } from './TourButton';
import { UnitFloorShot } from './UnitFloorShot';
import { hasUnitMedia, unitPhotos } from './unitGallery';
import { UnitFloorPlanCard } from './UnitFloorPlanCard';
import { UnitMediaViewer } from './UnitMediaViewer';
import { useUnitViewer } from './useUnitViewer';
import { useFloorShot } from './showcase/useFloorShot';
import { UnitCallCard } from './UnitCallCard';
import { isPursuable } from '../../../../utils/availability';
import { Shimmer } from '../../../shared/Shimmer';

interface DrawerUnitContentProps {
  slug: string;
  unitId: string;
  preview?: PublicUnit;
  onChildModalChange: (open: boolean) => void;
  /** Desktop: the details are the floating card beside the apartment showcase, which already shows its plan or photos. */
  besideShowcase?: boolean;
  /** The residence's floors: which have a picture to show the apartment on. */
  floors?: Pick<DevelopmentFloor, 'id' | 'hasViews'>[];
}

/** The drawer body: photos, heading + price, the floor plan, specs, features and the actions. */
export const DrawerUnitContent: React.FC<DrawerUnitContentProps> = ({ slug, unitId, preview, onChildModalChange, besideShowcase, floors }) => {
  const { t } = useTranslation('developments');
  const { unit: full, development, listings, companions, isLoading, error } = usePublicUnit(slug, unitId);
  const drawer = useUnitDrawer();
  const unit = full ?? preview;
  // Beside the showcase its floor picture is on the stage; here (phones, or no showcase) it is part of the details.
  const hasPicture = unit?.floorId ? floors?.find((f) => f.id === unit.floorId)?.hasViews : undefined;
  const floor = useFloorShot(slug, unit, { enabled: !besideShowcase, hasPicture });
  const media = useUnitViewer(onChildModalChange);

  if (!unit) {
    return isLoading ? (
      <div role="status" aria-busy="true" className="space-y-4 p-5">
        <span className="sr-only">{t('explorer.drawer.loading', 'Loading the apartment…')}</span>
        <Shimmer className="aspect-[4/3] w-full rounded-[22px]" />
        <Shimmer className="h-3 w-24" />
        <Shimmer className="h-8 w-1/2 rounded-lg" />
        <Shimmer className="h-20 w-full rounded-[22px]" />
        <div className="grid grid-cols-2 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <Shimmer key={i} className="h-14 rounded-2xl" />
          ))}
        </div>
      </div>
    ) : (
      <p role="alert" className="p-6 text-sm text-slate-600">
        {error ? t('explorer.drawer.loadError', 'This apartment could not be loaded.') : t('errors.notFound', 'Not found')}
      </p>
    );
  }

  const primary = listings.find((l) => l.id === unit.primaryListingId);
  const photos = unitPhotos(unit, primary);
  // No photo or plan: the floor picture leads, in place of the empty placeholder.
  const floorLeads = floor.status !== 'none' && !hasUnitMedia(unit, primary);

  return (
    <div className="pb-6">
      {floorLeads ? (
        <UnitFloorShot unit={unit} floor={floor} variant="hero" />
      ) : (
        // Beside the showcase (desktop) the photos are already on the stage.
        !besideShowcase && <UnitMedia unit={unit} photos={photos} onOpen={media.open} />
      )}
      <div className={besideShowcase ? 'space-y-5 px-6 pt-6' : 'space-y-5 px-5 pt-5'}>
        <UnitHeader unit={unit} variant={besideShowcase ? 'card' : 'sheet'} />

        <UnitFloorPlanCard unit={unit} onOpen={() => media.open({ kind: 'plan' })} />

        <TourButton unit={unit} />

        <UnitSpecs unit={unit} />

        {!floorLeads && <UnitFloorShot unit={unit} floor={floor} variant="section" />}

        <DrawerCompanions companions={companions} onOpen={drawer.open} />

        {unit.description && <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{unit.description}</p>}

        {isPursuable(unit.availability) && <UnitCallCard slug={slug} unitNumber={unit.unitNumber} />}

        {full && (
          <UnitActions
            slug={slug}
            unit={full}
            development={development}
            onModalChange={onChildModalChange}
          />
        )}
      </div>
      <UnitMediaViewer viewer={media.viewer} unit={unit} photos={photos} onClose={media.close} />
    </div>
  );
};
