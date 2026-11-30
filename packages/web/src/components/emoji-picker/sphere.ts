/**
 * Where an emoji sits on the sphere, and how the sphere is turned.
 *
 * Plain arithmetic, with nothing about React or the page in it. The sphere is
 * a grid wrapped round: a fixed number of rows, and columns without end, of
 * which the ones facing the reader are drawn. A list is laid down it column by
 * column, from the middle row outwards, so the first of them sit at the
 * equator, where they are largest.
 */

/** Rows of emoji from pole to pole. Odd, so one of them is the equator. */
export const ROWS = 9;
/** The angle from one row or column to the next. */
export const STEP = (17.5 * Math.PI) / 180;
/** Columns drawn each side of the one facing the reader. */
export const REACH = 5;

/** The order a column's rows are filled in: the equator, then outwards. */
export const ROW_ORDER: readonly number[] = (() => {
  const middle = (ROWS - 1) / 2;
  const order = [middle];
  for (let away = 1; away <= middle; away += 1) order.push(middle - away, middle + away);
  return order;
})();

const RANK = ROW_ORDER.reduce<number[]>((ranks, row, rank) => {
  ranks[row] = rank;
  return ranks;
}, []);

/** How many columns a list of this length takes. */
export const columnsFor = (count: number) => Math.max(1, Math.ceil(count / ROWS));

/** Wraps a column into the list's own columns, however far the sphere has been turned. */
export const wrap = (column: number, columns: number) => ((column % columns) + columns) % columns;

/** The place in the list at a column and row, or -1 past its end. */
export function indexAt(column: number, row: number, count: number): number {
  const index = wrap(column, columnsFor(count)) * ROWS + RANK[row]!;
  return index < count ? index : -1;
}

/** The column and row of a place in the list. */
export function cellOf(index: number): { column: number; row: number } {
  return { column: Math.floor(index / ROWS), row: ROW_ORDER[index % ROWS]! };
}

/** The column nearest to where the sphere is turned that shows the same thing as `column`. */
export function nearestColumn(column: number, columns: number, turned: number): number {
  const laps = Math.round((turned - column) / columns);
  return column + laps * columns;
}

export interface Place {
  x: number;
  y: number;
  z: number;
}

/**
 * Where a cell is, on a sphere of radius 1 turned to `turned` columns and
 * tipped by `tip`. Right is x, down is y, and z is towards the reader.
 */
export function placeOf(column: number, row: number, turned: number, tip: number): Place {
  const lon = (column - turned) * STEP;
  const lat = (row - (ROWS - 1) / 2) * STEP;
  const x = Math.cos(lat) * Math.sin(lon);
  const y = Math.sin(lat);
  const z = Math.cos(lat) * Math.cos(lon);
  return { x, y: y * Math.cos(tip) - z * Math.sin(tip), z: y * Math.sin(tip) + z * Math.cos(tip) };
}

/** One step of a spring with no bounce to it. */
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

/** A point on a circle, with 0 degrees to the right and 90 down, as SVG measures them. */
export const onCircle = (centre: number, radius: number, degrees: number) => ({
  x: centre + radius * Math.cos((degrees * Math.PI) / 180),
  y: centre + radius * Math.sin((degrees * Math.PI) / 180),
});

/** The `d` of an arc between two angles. `back` runs it anticlockwise, for text read along the foot of a circle. */
export function arcPath(centre: number, radius: number, from: number, to: number, back = false): string {
  const start = onCircle(centre, radius, from);
  const end = onCircle(centre, radius, to);
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  const fixed = (value: number) => Math.round(value * 100) / 100;
  return `M${fixed(start.x)} ${fixed(start.y)}A${radius} ${radius} 0 ${large} ${back ? 0 : 1} ${fixed(end.x)} ${fixed(end.y)}`;
}

/* -------------------------------------------------------------------------- */
/* Emoji                                                                      */
/* -------------------------------------------------------------------------- */

export interface EmojiEntry {
  /** The emoji itself. */
  emoji: string;
  /** Its name: "grinning face". */
  name: string;
  /** Words to find it by besides its name. */
  keywords?: string;
  /** Whether it takes a skin tone. */
  tones?: boolean;
}

/** One line of the data: `*👋|waving hand|wave hello`. */
export function parseLine(line: string): EmojiEntry {
  const tones = line.startsWith('*');
  const [emoji, name, keywords] = (tones ? line.slice(1) : line).split('|');
  return { emoji: emoji!, name: name ?? '', keywords: keywords ?? '', tones };
}

const TONES = ['', '\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}'];

/** An emoji in a skin tone, from 0 for none to 5. The tone goes after the first person in it. */
export function withTone(entry: EmojiEntry, tone: number): string {
  const modifier = TONES[tone];
  if (!entry.tones || !modifier) return entry.emoji;
  const [first, ...rest] = [...entry.emoji];
  return first! + modifier + rest.filter((part, index) => !(index === 0 && part === '️')).join('');
}

/** The entries that match every word, those whose name starts with the search first. */
export function search(entries: readonly EmojiEntry[], query: string): number[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const found: { index: number; score: number }[] = [];
  entries.forEach((entry, index) => {
    const name = entry.name.toLowerCase();
    const all = `${name} ${entry.keywords ?? ''}`;
    let score = 0;
    for (const word of words) {
      const at = all.split(/[^a-z0-9]+/).findIndex((each) => each.startsWith(word));
      if (at < 0) return;
      score += name.startsWith(word) ? 0 : name.includes(word) ? 1 : 2;
    }
    found.push({ index, score });
  });
  return found.sort((a, b) => a.score - b.score || a.index - b.index).map((each) => each.index);
}
