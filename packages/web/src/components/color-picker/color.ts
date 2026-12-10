/**
 * Colour arithmetic for the colour picker: reading what is typed, writing a
 * colour out in each format, moving between the models the parts are drawn
 * in, and naming a colour.
 *
 * Plain arithmetic, with nothing about React or the page in it. A colour is
 * held as red, green and blue from 0 to 255 and alpha from 0 to 1, because
 * that is what every format the picker reads can be turned into without loss.
 */

export interface Rgba {
  r: number;
  g: number;
  b: number;
  /** From 0 to 1. */
  a: number;
}

export interface Hsva {
  /** From 0 to 360. */
  h: number;
  /** From 0 to 1. */
  s: number;
  /** From 0 to 1. */
  v: number;
  /** From 0 to 1. */
  a: number;
}

/** The ways a colour can be written out. */
export type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'oklch';

export const FORMATS: readonly ColorFormat[] = ['hex', 'rgb', 'hsl', 'oklch'];

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const round = (value: number, places = 0) => {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
};

/* -------------------------------------------------------------------------- */
/* Models                                                                     */
/* -------------------------------------------------------------------------- */

export function hsvToRgb({ h, s, v, a }: Hsva): Rgba {
  const hue = (((h % 360) + 360) % 360) / 60;
  const chroma = v * s;
  const x = chroma * (1 - Math.abs((hue % 2) - 1));
  const [r, g, b] =
    hue < 1
      ? [chroma, x, 0]
      : hue < 2
        ? [x, chroma, 0]
        : hue < 3
          ? [0, chroma, x]
          : hue < 4
            ? [0, x, chroma]
            : hue < 5
              ? [x, 0, chroma]
              : [chroma, 0, x];
  const m = v - chroma;
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255, a };
}

export function rgbToHsv({ r, g, b, a }: Rgba): Hsva {
  const [red, green, blue] = [r / 255, g / 255, b / 255];
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const range = max - min;
  let h = 0;
  if (range > 0) {
    if (max === red) h = ((green - blue) / range) % 6;
    else if (max === green) h = (blue - red) / range + 2;
    else h = (red - green) / range + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : range / max, v: max, a };
}

function hslToRgb(h: number, s: number, l: number, a: number): Rgba {
  const v = l + s * Math.min(l, 1 - l);
  return hsvToRgb({ h, s: v === 0 ? 0 : 2 * (1 - l / v), v, a });
}

function rgbToHsl({ r, g, b }: Rgba) {
  const { h, s, v } = rgbToHsv({ r, g, b, a: 1 });
  const l = v * (1 - s / 2);
  return { h, s: l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l), l };
}

const toLinear = (channel: number) => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbToOklch({ r, g, b }: Rgba) {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: L, c: C, h: C < 0.0001 ? 0 : H };
}

function oklchToRgb(L: number, C: number, H: number, a: number): Rgba {
  const A = C * Math.cos((H * Math.PI) / 180);
  const B = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return {
    r: clamp(fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), 0, 255),
    g: clamp(fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), 0, 255),
    b: clamp(fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s), 0, 255),
    a,
  };
}

/* -------------------------------------------------------------------------- */
/* Reading and writing                                                        */
/* -------------------------------------------------------------------------- */

const number = (text: string, scale: number) =>
  text.endsWith('%') ? (parseFloat(text) / 100) * scale : parseFloat(text);

/**
 * A colour from what was typed: `#3b82f6`, `3b82f6`, `#38f`, `rgb(59 130 246)`,
 * `hsl(217 91% 60%)` or `oklch(0.62 0.19 260)`, each with an optional alpha.
 * `null` when it is not one.
 */
export function parseColor(input: string): Rgba | null {
  const text = input.trim().toLowerCase();
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text);
  if (hex) {
    let digits = hex[1]!;
    if (digits.length <= 4) digits = [...digits].map((each) => each + each).join('');
    const value = (at: number) => parseInt(digits.slice(at, at + 2), 16);
    return { r: value(0), g: value(2), b: value(4), a: digits.length === 8 ? round(value(6) / 255, 3) : 1 };
  }
  const call = /^(rgba?|hsla?|oklch)\(([^)]*)\)$/.exec(text);
  if (!call) return null;
  const parts = call[2]!
    .replace(/[,/]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((each) => each.replace(/deg$/, ''));
  if (parts.length < 3 || parts.length > 4 || parts.some((each) => !/^-?[\d.]+%?$/.test(each))) return null;
  const alpha = parts[3] === undefined ? 1 : clamp(number(parts[3], 1), 0, 1);
  const [first, second, third] = parts as [string, string, string];
  if (call[1]!.startsWith('rgb')) {
    return {
      r: clamp(number(first, 255), 0, 255),
      g: clamp(number(second, 255), 0, 255),
      b: clamp(number(third, 255), 0, 255),
      a: alpha,
    };
  }
  if (call[1]!.startsWith('hsl')) {
    return hslToRgb(parseFloat(first), clamp(number(second, 1), 0, 1), clamp(number(third, 1), 0, 1), alpha);
  }
  return oklchToRgb(clamp(number(first, 1), 0, 1), Math.max(0, number(second, 0.4)), parseFloat(third), alpha);
}

const pair = (value: number) =>
  Math.round(clamp(value, 0, 255))
    .toString(16)
    .padStart(2, '0');

/** `#3b82f6`, with two more digits when it is not opaque. */
export function toHex(color: Rgba): string {
  const alpha = color.a < 1 ? pair(color.a * 255) : '';
  return `#${pair(color.r)}${pair(color.g)}${pair(color.b)}${alpha}`;
}

/** The colour written in a format, as CSS reads it. */
export function formatColor(color: Rgba, format: ColorFormat): string {
  const alpha = color.a < 1 ? ` / ${round(color.a * 100)}%` : '';
  if (format === 'rgb') return `rgb(${round(color.r)} ${round(color.g)} ${round(color.b)}${alpha})`;
  if (format === 'hsl') {
    const { h, s, l } = rgbToHsl(color);
    return `hsl(${round(h)} ${round(s * 100)}% ${round(l * 100)}%${alpha})`;
  }
  if (format === 'oklch') {
    const { l, c, h } = rgbToOklch(color);
    return `oklch(${round(l, 3)} ${round(c, 3)} ${round(h)}${alpha})`;
  }
  return toHex(color).toUpperCase();
}

/** The colour without its alpha, written the short way for a field: `3B82F6`, `59 130 246`. */
export function formatBare(color: Rgba, format: ColorFormat): string {
  const opaque = { ...color, a: 1 };
  if (format === 'hex') return toHex(opaque).slice(1).toUpperCase();
  return formatColor(opaque, format).replace(/^[a-z]+\(|\)$/g, '');
}

/** What was typed in a format's field, read in that format. */
export function parseBare(input: string, format: ColorFormat, alpha: number): Rgba | null {
  const text = input.trim();
  const whole = format === 'hex' || text.startsWith('#') || /^[a-z]+\(/i.test(text);
  const color = parseColor(whole ? text : `${format}(${text})`);
  if (!color) return null;
  // What was typed keeps the alpha it had, unless it says one of its own.
  const ownAlpha = text.includes('/') || /^#?([0-9a-f]{4}|[0-9a-f]{8})$/i.test(text) || /^(rgba|hsla)\(/i.test(text);
  return ownAlpha ? color : { ...color, a: alpha };
}

/* -------------------------------------------------------------------------- */
/* Shades and names                                                           */
/* -------------------------------------------------------------------------- */

/**
 * The colour mixed towards black for a shade below 0, or towards white for
 * one above it. A shade of 0 is the colour itself.
 */
export function shadeOf(color: Rgba, shade: number): Rgba {
  const to = shade < 0 ? 0 : 255;
  const by = Math.abs(clamp(shade, -1, 1));
  return {
    r: color.r + (to - color.r) * by,
    g: color.g + (to - color.g) * by,
    b: color.b + (to - color.b) * by,
    a: color.a,
  };
}

/** The steps of brightness round the sphere, from darkest to lightest. 0 is the colour on the disc. */
export const SHADES: readonly number[] = [-0.8, -0.55, -0.12, 0, 0.38, 0.7];

/** Whether two colours are the same once written as hex. */
export const sameColor = (a: Rgba, b: Rgba) => toHex(a) === toHex(b);

// The hue each name begins at, round the wheel.
const HUE_NAMES: readonly [number, string][] = [
  [0, 'Red'],
  [10, 'Vermilion'],
  [20, 'Orange'],
  [38, 'Amber'],
  [50, 'Yellow'],
  [65, 'Lime'],
  [90, 'Green'],
  [140, 'Emerald'],
  [165, 'Teal'],
  [180, 'Cyan'],
  [192, 'Sky'],
  [205, 'Azure'],
  [225, 'Blue'],
  [240, 'Indigo'],
  [255, 'Violet'],
  [275, 'Purple'],
  [295, 'Magenta'],
  [320, 'Pink'],
  [340, 'Rose'],
  [352, 'Red'],
];

/** An English name for a colour: "Azure", "Dark teal", "Pale pink", "Grey". */
export function nameOf(color: Rgba): string {
  const { h, s, v } = rgbToHsv(color);
  const { l } = rgbToHsl(color);
  if (v < 0.12) return 'Black';
  if (s < 0.1) return l > 0.94 ? 'White' : l > 0.7 ? 'Light grey' : l < 0.3 ? 'Dark grey' : 'Grey';
  let name = 'Red';
  for (const [from, each] of HUE_NAMES) if (h >= from) name = each;
  if (s < 0.28) return `Greyish ${name.toLowerCase()}`;
  if (v < 0.5) return `Dark ${name.toLowerCase()}`;
  if (l > 0.82) return `Pale ${name.toLowerCase()}`;
  if (l > 0.7) return `Light ${name.toLowerCase()}`;
  return name;
}

/** Black or white, whichever reads on the colour. */
export function inkOn(color: Rgba): '#000' | '#fff' {
  const luminance = 0.2126 * toLinear(color.r) + 0.7152 * toLinear(color.g) + 0.0722 * toLinear(color.b);
  return luminance > 0.4 ? '#000' : '#fff';
}

/* -------------------------------------------------------------------------- */
/* Geometry                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * The hue and saturation at a point on a disc, from its middle. The hue runs
 * clockwise from the top, as a conic gradient draws it, and the saturation
 * grows from the middle to the rim. `turn` is how far the disc is turned, in
 * degrees.
 */
export function discAt(x: number, y: number, radius: number, turn = 0): { h: number; s: number } {
  let h = (Math.atan2(x, -y) * 180) / Math.PI - turn;
  h = ((h % 360) + 360) % 360;
  return { h, s: clamp(Math.hypot(x, y) / radius, 0, 1) };
}

/** Where a hue and saturation sit on a disc, from its middle. */
export function discPoint(h: number, s: number, radius: number, turn = 0): { x: number; y: number } {
  const angle = ((h + turn) * Math.PI) / 180;
  return { x: Math.sin(angle) * s * radius, y: -Math.cos(angle) * s * radius };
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
