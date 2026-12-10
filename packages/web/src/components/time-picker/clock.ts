/** A minute of the day, with midnight at zero. */
export function wrap(value: number, length: number): number {
  return ((value % length) + length) % length;
}

/** Read a strict 24-hour HH:MM value. */
export function toMinutes(value: string | null | undefined): number | null {
  if (!value) return null;
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

/** Write a minute of the day as HH:MM. */
export function fromMinutes(minutes: number): string {
  const value = wrap(Math.round(minutes), 1440);
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

/** Convert a 24-hour value to its 12-hour clock face and period. */
export function to12Hour(hour: number): { hour: number; period: 'AM' | 'PM' } {
  return { hour: hour % 12 || 12, period: hour < 12 ? 'AM' : 'PM' };
}

/** Convert a 12-hour clock face and period to a 24-hour value. */
export function to24Hour(hour: number, period: 'AM' | 'PM'): number {
  return (hour % 12) + (period === 'PM' ? 12 : 0);
}

/** Move an hour or a minute drum by one or more rows, wrapping at its end. */
export function stepTime(value: string, drum: 'hour' | 'minute', direction: number, step = 5): string {
  const total = toMinutes(value) ?? 0;
  const minuteStep = Math.max(1, Math.min(60, Math.trunc(step) || 5));
  if (drum === 'hour') return fromMinutes(total + direction * 60);
  const count = Math.ceil(60 / minuteStep);
  const index = Math.floor((total % 60) / minuteStep);
  return fromMinutes(Math.floor(total / 60) * 60 + wrap(index + direction, count) * minuteStep);
}

/** Parse a typed clock time, accepting a colon or dot and an optional period. */
export function parseTime(text: string): string | null {
  const match = /^\s*(\d{1,2})(?:[:.](\d{1,2}))?\s*(am|pm)?\s*$/i.exec(text);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  const period = match[3]?.toUpperCase() as 'AM' | 'PM' | undefined;
  if (minute > 59 || (period ? hour < 1 || hour > 12 : hour > 23)) return null;
  if (period) hour = to24Hour(hour, period);
  return fromMinutes(hour * 60 + minute);
}

/** The part of the day shown by the orbit and the name. */
export function partOfDay(hour: number): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

/** Minutes until the next occurrence of a time, rounded up to whole minutes. */
export function minutesUntil(value: string, now: Date): number {
  const target = toMinutes(value) ?? 0;
  const current = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60 + now.getMilliseconds() / 60000;
  return Math.ceil(wrap(target - current, 1440));
}

/** The short relative label beneath the ball. */
export function relativeTime(value: string, now: Date): string {
  const remaining = minutesUntil(value, now);
  return `in ${Math.floor(remaining / 60)} h ${remaining % 60} min`;
}

/** Format a value for the selected hour cycle. */
export function displayTime(value: string, hourCycle: 12 | 24): string {
  const total = toMinutes(value);
  if (total === null) return '';
  const minute = String(total % 60).padStart(2, '0');
  if (hourCycle === 24) return `${String(Math.floor(total / 60)).padStart(2, '0')}:${minute}`;
  const face = to12Hour(Math.floor(total / 60));
  return `${face.hour}:${minute} ${face.period}`;
}

/** One step of a spring with no bounce to it, for the drums settling on a row. */
export function follow(value: number, velocity: number, goal: number, stiffness: number, seconds: number) {
  const damping = 2 * Math.sqrt(stiffness);
  // Small steps, so a slow frame does not throw it past where it is going.
  const steps = Math.max(1, Math.ceil(seconds / 0.008));
  const dt = seconds / steps;
  let v = velocity;
  let x = value;
  for (let step = 0; step < steps; step += 1) {
    v += (stiffness * (goal - x) - damping * v) * dt;
    x += v * dt;
  }
  return { value: x, velocity: v };
}
