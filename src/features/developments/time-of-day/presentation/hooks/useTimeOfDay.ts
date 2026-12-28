import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { animate, useMotionValue, useReducedMotion, type MotionValue } from 'framer-motion';
import { clampTime, dayPassing, lightStops, type LightStop, type LitView } from '../../domain/timeOfDay';

export interface TimeOfDay {
  /** 0 daylight … 3 night. A motion value: moving it repaints the pictures without rendering the explorer again. */
  time: MotionValue<number>;
  stops: LightStop[];
  /** Every picture of the view has arrived. */
  ready: boolean;
  playing: boolean;
  /** The visitor picks a time; stops the day if it was passing. */
  pick: (time: number) => void;
  togglePlay: () => void;
  onPicture: (url: string, ok: boolean) => void;
}

/**
 * The time of day on the explorer's stage. It is kept while the visitor
 * circles the building or goes into it, as far as the pictures there allow.
 * The first time a view's pictures have all arrived, the day passes once by
 * itself so visitors see that it can (never with reduced motion, and not once
 * they have touched the slider).
 */
export function useTimeOfDay(view: LitView | undefined): TimeOfDay {
  const reduced = !!useReducedMotion();
  const [arrived, setArrived] = useState<ReadonlySet<string>>(new Set());
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  const stops = useMemo(() => lightStops(view, failed), [view, failed]);
  const mainAt = stops.find((s) => s.main)?.at ?? 0;
  const time = useMotionValue(mainAt);
  const [playing, setPlaying] = useState(false);
  const introduced = useRef(false);
  const touched = useRef(false);
  const running = useRef<{ stop: () => void } | null>(null);
  const signature = stops.map((s) => `${s.at}:${s.url}`).join('|');
  const ready = stops.length > 1 && stops.every((s) => s.main || arrived.has(s.url));

  const stop = useCallback(() => {
    running.current?.stop();
    running.current = null;
    setPlaying(false);
  }, []);

  const pass = useCallback(
    (repeat: number) => {
      const day = dayPassing(stops, time.get());
      if (!day) return;
      running.current?.stop();
      setPlaying(true);
      running.current = animate(time, day.values, { duration: day.duration, times: day.times, ease: 'linear', repeat, onComplete: () => setPlaying(false) });
    },
    [stops, time]
  );

  // Another view: the day stands still, at the time it was (or, untouched, at what the view's own picture shows).
  useEffect(() => {
    stop();
    time.set(touched.current ? clampTime(stops, time.get()) : mainAt);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `signature` stands for the stops
  }, [signature, stop, time]);

  useEffect(() => {
    if (!ready || reduced || introduced.current || touched.current) return;
    introduced.current = true;
    pass(0);
  }, [ready, reduced, pass]);

  useEffect(() => () => running.current?.stop(), []);

  const pick = useCallback(
    (next: number) => {
      touched.current = true;
      stop();
      time.set(next);
    },
    [stop, time]
  );
  const togglePlay = useCallback(() => {
    touched.current = true;
    if (running.current && playing) stop();
    else pass(Infinity);
  }, [pass, playing, stop]);
  const onPicture = useCallback((url: string, ok: boolean) => (ok ? setArrived : setFailed)((s) => (s.has(url) ? s : new Set(s).add(url))), []);

  return { time, stops, ready, playing, pick, togglePlay, onPicture };
}
