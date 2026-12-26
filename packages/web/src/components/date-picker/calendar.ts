/** Local calendar days, independent of their time of day. */
export function day(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, count: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
}

export function sameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
  return (
    !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  );
}

export function startOfWeek(date: Date, weekStartsOn: 0 | 1 = 1): Date {
  return addDays(day(date), -((date.getDay() - weekStartsOn + 7) % 7));
}

/** Complete calendar rows, including the neighbouring month's days. */
export function weeksOfMonth(date: Date, weekStartsOn: 0 | 1 = 1): Date[][] {
  const first = startOfWeek(new Date(date.getFullYear(), date.getMonth(), 1), weekStartsOn);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const count = Math.ceil(
    (Math.round((startOfWeek(last, weekStartsOn).getTime() - first.getTime()) / 86400000) + 7) / 7,
  );
  return Array.from({ length: count }, (_, row) =>
    Array.from({ length: 7 }, (_, col) => addDays(first, row * 7 + col)),
  );
}

/** The vertical drum in the approved drawing. */
export function drumPosition(k: number, centre = 190): { y: number; sx: number; sy: number } {
  const latitude = (k * 25 * Math.PI) / 180;
  const cosine = Math.max(0, Math.cos(latitude));
  const size = 0.55 + 0.45 * cosine;
  return { y: centre + 6 + 94 * Math.sin(latitude), sx: size, sy: size * Math.sqrt(cosine) };
}

const latin = (locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { ...options, numberingSystem: 'latn' });

export function formatDate(
  date: Date,
  locale = 'en-GB',
  options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' },
): string {
  const text = latin(locale, options).format(date);
  // British English abbreviates September to four letters; every other month has three, so it would stand out.
  return locale.startsWith('en') ? text.replace(/\bSept\b/, 'Sep') : text;
}

/**
 * The short names of seven days in a row, for the columns of a month or the days of a week.
 *
 * English names are cut to two letters. In another language a cut name can be wrong: Turkish "Pzt", Monday, cut to
 * "Pz" reads as Sunday, and the Arabic names all cut to the same article. Those use the locale's narrow names where
 * they tell the seven days apart, and its short names where they do not.
 */
export function weekdayHeads(week: Date[], locale = 'en-GB'): string[] {
  const names = (weekday: 'short' | 'narrow') => week.map((date) => formatDate(date, locale, { weekday }));
  if (locale.startsWith('en')) return names('short').map((name) => name.slice(0, 2));
  const narrow = names('narrow');
  return new Set(narrow).size === week.length ? narrow : names('short');
}

export function formatRange(from: Date, to: Date | undefined, locale = 'en-GB'): string {
  if (!to) return formatDate(from, locale);
  const nights = Math.round(
    (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
      Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
      86400000,
  );
  const month = formatDate(to, locale, { month: 'short' });
  return `${from.getDate()} – ${to.getDate()} ${month} · ${nights} ${nights === 1 ? 'night' : 'nights'}`;
}

/** Dates accepted by the curved search field. Invalid or ambiguous input returns null. */
export function parseDate(input: string, today: Date = new Date(), locale = 'en-GB'): Date | null {
  const text = input.trim().toLocaleLowerCase(locale).replace(/\.$/, '');
  if (!text) return null;
  if (text === 'today') return day(today);
  if (text === 'tomorrow') return addDays(today, 1);
  const next = /^next\s+([\p{L}]+)$/u.exec(text);
  if (next) {
    const names = Array.from({ length: 7 }, (_, i) =>
      formatDate(addDays(new Date(2026, 11, 6), i), locale, { weekday: 'short' }).toLocaleLowerCase(locale),
    );
    const index = names.findIndex((name) => name.startsWith(next[1]!) || next[1]!.startsWith(name));
    if (index < 0) return null;
    const offset = (index - today.getDay() + 7) % 7 || 7;
    return addDays(today, offset);
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (iso) return validDate(+iso[1]!, +iso[2]! - 1, +iso[3]!);
  const short = /^(\d{1,2})\s+([\p{L}]+)(?:\s+(\d{4}))?$/u.exec(text);
  if (!short) return null;
  const months = Array.from({ length: 12 }, (_, i) =>
    formatDate(new Date(2026, i, 1), locale, { month: 'short' }).toLocaleLowerCase(locale),
  );
  const month = months.findIndex((name) => name.startsWith(short[2]!) || short[2]!.startsWith(name));
  return month < 0 ? null : validDate(short[3] ? +short[3] : today.getFullYear(), month, +short[1]!);
}

function validDate(year: number, month: number, date: number): Date | null {
  const result = new Date(year, month, date);
  return result.getFullYear() === year && result.getMonth() === month && result.getDate() === date ? result : null;
}

/** One step of a spring with no bounce to it, for the drum settling on a week. */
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

/** The same day of the month `count` months on, pulled back to the month's last day where it has fewer. */
export function addMonths(date: Date, count: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + count, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), last));
}
