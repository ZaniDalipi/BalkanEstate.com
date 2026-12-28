import React, { useRef, useState } from 'react';
import { useMotionValueEvent } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Pause, Play } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { LIGHT_NAMES, nearestStop, stepStop, type SceneLight } from '../../domain/timeOfDay';
import type { TimeOfDay } from '../hooks/useTimeOfDay';

interface TimeOfDaySliderProps {
  day: TimeOfDay;
  className?: string;
}

/** The sky along the slider: noon, sunset, blue hour, night. */
const SKY = 'linear-gradient(90deg,#bfe3ff 0%,#fbbf6b 38%,#5b6fd6 70%,#1e1b4b 100%)';

/**
 * "Time of day" over the building: a slider from daylight to night (the
 * windows light up), saying what it shows, and a button that lets the day
 * pass. Nothing when the view has one picture only.
 */
export const TimeOfDaySlider: React.FC<TimeOfDaySliderProps> = ({ day, className }) => {
  const { t } = useTranslation('developments');
  const { stops, time, ready, playing } = day;
  const input = useRef<HTMLInputElement>(null);
  const [light, setLight] = useState<SceneLight | undefined>(() => nearestStop(stops, time.get())?.light);
  // The thumb follows the time by itself; only a new name renders this again.
  useMotionValueEvent(time, 'change', (now) => {
    if (input.current) input.current.value = String(now);
    setLight(nearestStop(stops, now)?.light);
  });
  if (stops.length < 2) return null;

  const shown = light && stops.some((s) => s.light === light) ? light : (nearestStop(stops, time.get()) ?? stops[0]).light;
  const name = t(`explorer.time.${shown}`, LIGHT_NAMES[shown]);
  const heading = t('explorer.time.title', 'Time of day');

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!step) return;
    // One picture per key press; a hundredth of a day would seem to do nothing.
    e.preventDefault();
    const next = stepStop(stops, time.get(), step);
    if (next) day.pick(next.at);
  };

  return (
    <div role="group" aria-label={heading} aria-busy={!ready} data-testid="time-of-day" className={cn('flex w-72 max-w-full items-center gap-2 rounded-2xl bg-slate-950/65 py-1.5 pl-1.5 pr-4 text-white ring-1 ring-white/15 backdrop-blur-md', className)}>
      <button
        type="button"
        onClick={day.togglePlay}
        disabled={!ready}
        aria-label={playing ? t('explorer.time.pause', 'Stop the day') : t('explorer.time.play', 'Let the day pass')}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50"
      >
        {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-2 text-xs">
          <span className="shrink-0 text-white/75">{heading}</span>
          <span className="truncate font-semibold">{name}</span>
        </p>
        <input
          ref={input}
          type="range"
          min={stops[0].at}
          max={stops[stops.length - 1].at}
          step={0.01}
          defaultValue={time.get()}
          onChange={(e) => day.pick(Number(e.target.value))}
          onKeyDown={onKeyDown}
          aria-label={heading}
          aria-valuetext={name}
          style={{ backgroundImage: SKY }}
          className={cn('time-of-day-range mt-1 block w-full', !ready && 'animate-pulse motion-reduce:animate-none')}
        />
      </div>
    </div>
  );
};
