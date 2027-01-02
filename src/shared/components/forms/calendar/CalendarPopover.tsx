import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { placePopover, type PopoverPlace } from '@/src/shared/utils/popoverPlace';
import { isoDay } from '@/src/shared/utils/calendarDays';
import MonthCalendar from './MonthCalendar';

interface Props {
  /** The field the calendar belongs to. */
  anchor: React.RefObject<HTMLElement>;
  value: string;
  min: string;
  max: string;
  onPick: (day: string) => void;
  onDismiss: () => void;
}

const WIDTH = 320;

/** The calendar above the page, next to its field: no dialog or narrow column can cut it off. */
export const CalendarPopover: React.FC<Props> = ({ anchor, onDismiss, ...calendar }) => {
  const { t } = useTranslation('common');
  const box = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<PopoverPlace | null>(null);
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;

  useLayoutEffect(() => {
    const follow = () => {
      if (!anchor.current || !box.current) return;
      const screen = { width: window.innerWidth, height: window.innerHeight };
      setPlace(placePopover(anchor.current.getBoundingClientRect(), { width: WIDTH, height: box.current.offsetHeight }, screen));
    };
    follow();
    window.addEventListener('resize', follow);
    window.addEventListener('scroll', follow, true);
    return () => { window.removeEventListener('resize', follow); window.removeEventListener('scroll', follow, true); };
  }, [anchor]);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!box.current?.contains(target) && !anchor.current?.contains(target)) dismiss.current();
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [anchor]);

  return createPortal(
    // stopPropagation: Esc closes the calendar, not the dialog around the field
    // role="dialog": forms that listen for Esc see a layer above them; z: above the highest of them (99999)
    <div ref={box} role="dialog" aria-label={t('calendar.chooseDate', { defaultValue: 'Choose a date' })} className="fixed z-[100000]" style={{ width: place?.width ?? WIDTH, left: place?.left ?? 0, top: place?.top ?? 0 }}
      onKeyDown={(event) => { if (event.key === 'Escape') event.stopPropagation(); }}>
      <MonthCalendar {...calendar} openAt={isoDay(new Date())} onDismiss={onDismiss} className="shadow-xl" />
    </div>,
    document.body,
  );
};
