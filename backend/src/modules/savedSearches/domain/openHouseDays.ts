/**
 * "This weekend" and "this week" for a search nobody is looking at: in Central
 * European time, where most of the region is. Pure.
 */
const ZONE = 'Europe/Belgrade';
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONE, weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
});

function localParts(at: Date) {
  const parts = Object.fromEntries(FORMAT.formatToParts(at).map(({ type, value }) => [type, value]));
  return {
    weekday: WEEKDAYS.indexOf(parts.weekday),
    /** The local date and time, as if it were UTC. */
    clock: Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute)),
    midnight: Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)),
  };
}

/** Local midnight, `days` after today. */
function midnightIn(days: number, now: Date): Date {
  const wanted = localParts(now).midnight + days * DAY_MS;
  // The offset on that day, which may not be today's.
  const offset = localParts(new Date(wanted)).clock - wanted;
  return new Date(wanted - offset);
}

export interface Days {
  from: Date;
  to: Date;
}

/** Saturday 00:00 to Monday 00:00; on those days, the weekend under way. */
export function weekend(now: Date): Days {
  const { weekday } = localParts(now);
  const saturday = weekday === 0 ? -1 : 6 - weekday;
  return { from: midnightIn(saturday, now), to: midnightIn(saturday + 2, now) };
}

/** From now to the end of Sunday. */
export function restOfWeek(now: Date): Days {
  const { weekday } = localParts(now);
  return { from: now, to: midnightIn(weekday === 0 ? 1 : 8 - weekday, now) };
}
