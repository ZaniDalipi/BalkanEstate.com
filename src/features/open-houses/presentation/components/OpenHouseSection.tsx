import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOpenHouses } from '../hooks/useOpenHouses';
import { useRsvp } from '../hooks/useOpenHouseMutations';
import { formatOpenHouseWindow } from '../../domain/openHouseFormat';
import { buildOpenHouseIcs } from '../../domain/openHouseIcs';
import { downloadIcs } from '../dom/downloadIcs';
import { openHouseErrorKey } from '../../domain/openHouseErrorKey';
import type { OpenHouse, RsvpInput } from '../../domain/openHouse';
import OpenHouseSlot from './OpenHouseSlot';
import RsvpDialog from './RsvpDialog';

interface OpenHouseSectionProps {
  property: { id: string; title?: string; address?: string; city?: string; country?: string };
  viewer: RsvpInput & { isSignedIn: boolean };
  /** Opens the private viewing scheduler, when the listing takes viewings. */
  onRequestViewing?: () => void;
  /** Otherwise: write to the seller. */
  onAskSeller: () => void;
}


/**
 * The listing's upcoming open houses. Open houses are optional, so when the
 * owner hasn't planned one (or they can't be loaded) this renders nothing.
 */
const OpenHouseSection: React.FC<OpenHouseSectionProps> = ({ property, viewer, onRequestViewing, onAskSeller }) => {
  const { t, i18n } = useTranslation('property');
  const { data: openHouses } = useOpenHouses(property.id);
  const { join, leave } = useRsvp(property.id, viewer.isSignedIn);
  const [selected, setSelected] = useState<OpenHouse | null>(null);

  if (!openHouses || openHouses.length === 0) return null;

  const errorMessage = (e: unknown): string => {
    const { key, defaultValue } = openHouseErrorKey(e);
    return t(key, { defaultValue });
  };

  const label = (oh: OpenHouse) => {
    const { day, time } = formatOpenHouseWindow(oh.startsAt, oh.endsAt, i18n.language);
    return `${day} · ${time}`;
  };
  const fallback = onRequestViewing
    ? { label: t('openHouse.requestViewing', { defaultValue: 'Request a private viewing' }), onClick: onRequestViewing }
    : { label: t('openHouse.askSeller', { defaultValue: 'Ask the seller for another time' }), onClick: onAskSeller };

  const addToCalendar = (oh: OpenHouse) => {
    const title = t('openHouse.calendarTitle', { title: property.title ?? '', defaultValue: 'Open house: {{title}}' });
    const location = [property.address, property.city, property.country].filter(Boolean).join(', ');
    downloadIcs('open-house.ics', buildOpenHouseIcs({
      id: oh.id, title, location, url: window.location.href, startsAt: oh.startsAt, endsAt: oh.endsAt, description: oh.note,
    }));
  };

  return (
    <section data-open-house-section aria-labelledby={`open-house-${property.id}`} className="scroll-mt-24 rounded-xl border border-emerald-200 bg-white p-4 shadow-lg">
      <h3 id={`open-house-${property.id}`} className="text-base font-bold text-neutral-900">
        {t('openHouse.title', { defaultValue: 'Open house' })}
      </h3>
      <p className="mt-0.5 text-sm text-neutral-600">
        {t('openHouse.subtitle', { defaultValue: 'Drop by and see it in person — no appointment needed.' })}
      </p>
      <ul className="mt-3 space-y-2">
        {openHouses.map((oh) => (
          <OpenHouseSlot
            key={oh.id}
            openHouse={oh}
            busy={(join.isPending && join.variables?.openHouseId === oh.id) || (leave.isPending && leave.variables?.openHouseId === oh.id)}
            onRsvp={() => { join.reset(); setSelected(oh); }}
            onCancelRsvp={() => leave.mutate({ openHouseId: oh.id, rsvpId: oh.myRsvpId })}
            onAddToCalendar={() => addToCalendar(oh)}
            fallback={fallback}
          />
        ))}
      </ul>
      {leave.isError && <p role="alert" className="mt-2 text-sm text-red-600">{errorMessage(leave.error)}</p>}

      {selected && (
        <RsvpDialog
          key={selected.id}
          open
          whenLabel={label(selected)}
          defaults={{ name: viewer.name, email: viewer.email, phone: viewer.phone }}
          submitting={join.isPending}
          serverError={join.isError ? errorMessage(join.error) : null}
          onSubmit={(input) => join.mutate({ openHouseId: selected.id, input }, { onSuccess: () => setSelected(null) })}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
};

export default OpenHouseSection;
