'use client';

/**
 * ColorPicker — chooses a colour, from a disc of every hue with what you need
 * round its edge.
 *
 * ```tsx
 * <ColorPicker value={color} onValueChange={setColor}>
 *   <ColorPicker.Field>
 *     <ColorPicker.Trigger />
 *   </ColorPicker.Field>
 *   <ColorPicker.Content>
 *     <ColorPicker.Sphere />
 *   </ColorPicker.Content>
 * </ColorPicker>
 * ```
 *
 * ## The disc is the ball
 *
 * Hue runs round the disc and saturation out from its white middle, so one
 * press says both. Brightness is the one thing a disc cannot hold, and it is
 * six steps on the lower left, each a shade of whatever is on the disc, so the
 * step you are on stays put while the hue changes.
 *
 * ## Everything round it is on its curve
 *
 * The value is in a pill bent round the top, where it can be typed in any
 * format. The swatches are on an orbit down the right, with a plus that keeps
 * the colour among them, and the colour's name is bent beneath. The picker is
 * one round object and needs no panel behind it.
 *
 * ## Five ways to pick
 *
 * `Sphere` for the whole of it. `Fan` for half the disc rising out of a value
 * bar, where there is less height. `Panel` for a square, tracks and fields in a
 * form. `Swatches` for a row of the usual few. `Field` for a closed line that
 * opens one of the others in `Content`.
 */
import { Popover } from '@base-ui/react/popover';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { tv } from 'tailwind-variants';
import {
  FORMATS,
  SHADES,
  arcPath,
  discAt,
  discPoint,
  formatBare,
  formatColor,
  hsvToRgb,
  nameOf,
  onCircle,
  parseBare,
  parseColor,
  rgbToHsv,
  shadeOf,
  toHex,
  type ColorFormat,
  type Rgba,
} from './color';

export type { ColorFormat, Rgba } from './color';
export { formatColor, nameOf, parseColor, toHex } from './color';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Every hue, red at the top and round clockwise, as the disc and the hue track draw them. */
const HUES =
  'hsl(0 90% 55%),hsl(30 95% 55%),hsl(55 95% 52%),hsl(90 75% 48%),hsl(150 70% 42%),hsl(185 80% 45%),hsl(215 85% 56%),hsl(255 75% 62%),hsl(290 70% 58%),hsl(330 80% 58%),hsl(360 90% 55%)';
const CHECKER = 'repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/8px 8px';

const pickerVariants = tv({
  slots: {
    field: [
      'flex h-12 w-full min-w-0 items-center gap-2 rounded-full border bg-popover ps-4 pe-1.5 text-sm text-popover-foreground',
      'shadow-[0_10px_24px_-12px_rgb(0_0_0/0.18)] transition-[border-color,box-shadow] focus-within:border-info focus-within:ring-[3px] focus-within:ring-info/20',
      '[&_[data-slot=color-picker-trigger]]:bg-muted [&_[data-slot=color-picker-trigger]]:text-foreground [&_[data-slot=color-picker-trigger]]:shadow-[inset_0_0_0_1px_var(--border)]',
    ],
    fieldChip: 'size-4 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]',
    fieldInput:
      'h-full min-w-0 flex-1 bg-transparent font-mono uppercase outline-none placeholder:normal-case placeholder:text-muted-foreground',
    trigger: [
      'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none',
      'transition-[background-color,color,scale] duration-150 hover:bg-foreground/[0.07] hover:text-foreground active:scale-90 data-popup-open:bg-foreground/[0.1] data-popup-open:text-foreground',
      'focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-4',
    ],
    positioner: 'z-50 outline-none',
    content: [
      'origin-(--transform-origin) outline-none transition-[opacity,scale] duration-[380ms] ease-[cubic-bezier(0.23,1.1,0.32,1)]',
      'data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-75 data-ending-style:opacity-0 data-ending-style:duration-150 motion-reduce:transition-none',
    ],
    sphere: 'relative select-none',
    disc: [
      'absolute touch-none cursor-crosshair rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background',
      // The page is hidden behind it and darkens towards its edge, so it reads as a ball.
      'shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45)] dark:shadow-[0_24px_60px_-24px_rgb(0_0_0/0.9),inset_0_0_0_1px_var(--border)]',
    ],
    thumb: 'pointer-events-none absolute rounded-full border-[3px] border-white shadow-[0_0_0_1.5px_rgb(0_0_0/0.2)]',
    arcInput: 'absolute cursor-text bg-transparent p-0 text-transparent caret-transparent opacity-0 outline-none',
    arcText: 'fill-foreground font-mono text-[0.875rem] font-medium uppercase',
    arcHint: 'fill-muted-foreground text-[0.875rem]',
    arcName: 'fill-muted-foreground text-[0.8125rem] font-medium',
    eyedropper:
      'absolute flex size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-transparent outline-none focus-visible:ring-2 focus-visible:ring-ring',
    swatch: [
      'absolute flex size-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full outline-none',
      'transition-[background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none',
      'aria-pressed:bg-muted aria-pressed:shadow-[inset_0_0_0_1px_var(--border)]',
      'after:size-5 after:rounded-full after:bg-(--swatch) after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] after:transition-[scale] after:duration-150 after:content-[""] hover:after:scale-110 aria-pressed:after:scale-110',
    ],
    add: [
      'absolute flex size-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none',
      'transition-[background-color,color] hover:bg-foreground/[0.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4',
    ],
    shade: [
      'absolute flex size-5 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full outline-none',
      'after:size-[11px] after:rounded-full after:bg-(--shade) after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] after:transition-[scale,box-shadow] after:duration-200 after:content-[""] hover:after:scale-125',
      'aria-checked:after:size-[14px] aria-checked:after:shadow-[0_0_0_2px_var(--background),0_0_0_3.5px_var(--shade)] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:after:transition-none',
    ],
    fan: 'relative flex select-none flex-col items-center',
    fanArch: 'relative cursor-crosshair touch-none overflow-hidden outline-none',
    fanSkin: 'absolute rounded-full bg-popover shadow-[0_0_0_1px_var(--border)]',
    fanDisc: 'absolute rounded-full',
    fanHub: 'pointer-events-none absolute size-[68px] rounded-full bg-popover shadow-[0_0_0_1px_var(--border)]',
    fanChip: 'pointer-events-none absolute size-10 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]',
    fanThumb:
      'pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white',
    fanBar: [
      'relative z-10 -mt-px flex h-12 items-center gap-2 rounded-full border bg-popover ps-4 pe-1.5 text-sm text-popover-foreground shadow-[0_10px_24px_-12px_rgb(0_0_0/0.18)] transition-[border-color,box-shadow]',
      'focus-within:border-info focus-within:ring-[3px] focus-within:ring-info/20',
    ],
    fanInput: 'h-full min-w-0 flex-1 bg-transparent font-mono text-sm uppercase outline-none',
    fanAlpha: 'shrink-0 font-mono text-xs text-muted-foreground',
    format: [
      'inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted px-2.5 text-xs font-medium uppercase text-foreground outline-none shadow-[inset_0_0_0_1px_var(--border)]',
      'transition-[scale] active:scale-95 focus-visible:ring-2 focus-visible:ring-ring',
    ],
    panel:
      'w-[16.5rem] max-w-[calc(100vw-1rem)] rounded-2xl border bg-popover p-3 text-popover-foreground shadow-[0_16px_40px_-20px_rgb(0_0_0/0.25)]',
    area: 'relative h-[150px] touch-none cursor-crosshair rounded-[10px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] outline-none focus-visible:ring-2 focus-visible:ring-ring',
    areaThumb:
      'pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgb(0_0_0/0.2)]',
    tools: 'mt-3 flex items-center gap-2.5',
    tool: [
      'inline-flex size-[30px] shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)] outline-none',
      'transition-[background-color,color] hover:bg-foreground/[0.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-50 [&_svg]:size-[15px]',
    ],
    tracks: 'grid min-w-0 flex-1 gap-2',
    track:
      'relative h-2.5 touch-none cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring',
    trackThumb:
      'pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.2),0_1px_3px_rgb(0_0_0/0.2)]',
    inputs: 'mt-3 flex gap-1.5',
    select:
      'relative flex h-8 shrink-0 items-center gap-1 rounded-lg border border-input px-2 text-xs uppercase text-muted-foreground focus-within:border-info [&_svg]:size-3.5',
    input:
      'h-8 min-w-0 rounded-lg border border-input bg-transparent px-2.5 font-mono text-[0.8125rem] uppercase outline-none focus:border-info focus:ring-[3px] focus:ring-info/20',
    grid: 'mt-3 flex flex-wrap gap-[7px] border-t pt-3',
    gridSwatch: [
      'size-[22px] cursor-pointer rounded-[7px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] outline-none transition-[scale] active:scale-90',
      'aria-pressed:shadow-[0_0_0_2px_var(--popover),0_0_0_3.5px_var(--swatch)] focus-visible:ring-2 focus-visible:ring-ring',
    ],
    row: 'inline-flex items-center gap-1 rounded-full border bg-popover p-1.5 text-popover-foreground shadow-[0_10px_24px_-12px_rgb(0_0_0/0.18)]',
    rowItem: [
      'relative flex cursor-pointer items-center justify-center rounded-full outline-none',
      'transition-[width,height] duration-200 ease-[cubic-bezier(0.3,1.5,0.5,1)] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none',
    ],
    rowDot: [
      'rounded-full bg-(--swatch) shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] transition-[width,height] duration-200 ease-[cubic-bezier(0.3,1.5,0.5,1)] motion-reduce:transition-none',
      'in-aria-pressed:shadow-[0_0_0_2.5px_var(--popover),0_0_0_4px_var(--swatch)]',
    ],
    rowName:
      'pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground',
    rowSeparator: 'mx-0.5 h-6 w-px bg-border',
  },
});

/* -------------------------------------------------------------------------- */
/* Icons                                                                      */
/* -------------------------------------------------------------------------- */

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function EyedropperPaths() {
  return (
    <>
      <path
        {...stroke}
        d="M13.435 7L7.159 13.276M7.159 13.276L4.827 15.608C3.926 16.509 3.475 16.96 3.237 17.533C3 18.107 3 18.744 3 20.019V21H3.981C5.256 21 5.893 21 6.467 20.763C7.04 20.525 7.491 20.074 8.392 19.173L14.289 13.276M7.159 13.276H14.289M14.289 13.276L17 10.565"
      />
      <path
        {...stroke}
        d="M19.209 8.389L20.82 10M19.209 8.389L20.071 7.527C20.363 7.234 20.509 7.088 20.611 6.945C21.13 6.217 21.13 5.24 20.611 4.511C20.509 4.368 20.363 4.222 20.071 3.929C19.778 3.637 19.632 3.491 19.489 3.389C18.761 2.87 17.783 2.87 17.055 3.389C16.912 3.491 16.766 3.637 16.473 3.929L15.611 4.791M19.209 8.389L15.611 4.791M14 3.18L15.611 4.791"
      />
    </>
  );
}

const Eyedropper = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <EyedropperPaths />
  </svg>
);

const Plus = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path {...stroke} d="M12 4V20M20 12H4" />
  </svg>
);

const Chevron = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path {...stroke} d="M18 9C18 9 13.581 15 12 15C10.419 15 6 9 6 9" />
  </svg>
);

const Palette = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground">
    <path
      {...stroke}
      d="M22 12C22 6.477 17.523 2 12 2C6.477 2 2 6.477 2 12C2 17.523 6.477 22 12 22C12.842 22 14 22.116 14 21C14 20.391 13.683 19.921 13.369 19.454C12.908 18.772 12.452 18.095 13 17C13.667 15.667 14.778 15.667 16.482 15.667C17.333 15.667 18.333 15.667 19.5 15.5C21.601 15.2 22 13.908 22 12Z"
    />
    <circle {...stroke} cx="9.5" cy="8.5" r="1.5" />
    <circle {...stroke} cx="16.5" cy="9.5" r="1.5" />
    <circle cx="7" cy="15" r="1" fill="currentColor" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* Root                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * The colour as the picker holds it: a point on the disc, how far it is
 * shaded towards black or white, and its alpha. Holding the point rather than
 * the colour keeps the hue when the colour is grey, and keeps the shades still
 * while one of them is chosen.
 */
interface Held {
  h: number;
  s: number;
  shade: number;
  a: number;
}

const heldOf = (color: Rgba, hue?: number): Held => {
  const hsv = rgbToHsv(color);
  return { h: hsv.s === 0 && hue !== undefined ? hue : hsv.h, s: hsv.s, shade: hsv.v - 1, a: color.a };
};
const colorOf = (held: Held): Rgba => shadeOf(hsvToRgb({ h: held.h, s: held.s, v: 1, a: held.a }), held.shade);

interface PickerContextValue {
  held: Held;
  color: Rgba;
  /** `#3b82f6`, or with alpha `#3b82f680`. */
  hex: string;
  name: string;
  format: ColorFormat;
  setFormat: (format: ColorFormat) => void;
  alpha: boolean;
  swatches: readonly string[];
  addSwatch: () => void;
  /** Sets the colour from a point on the disc, keeping its shade. */
  setDisc: (h: number, s: number) => void;
  setShade: (shade: number) => void;
  setColor: (color: Rgba, hue?: number) => void;
  setHeld: (held: Held) => void;
}

const PickerContext = createContext<PickerContextValue | null>(null);

function usePicker(part: string) {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`${part} must be used inside <ColorPicker>.`);
  return picker;
}

const DEFAULT_SWATCHES = ['#ef4444', '#f59e0b', '#10b981', '#0d9488', '#3b82f6', '#8b5cf6', '#ec4899', '#262626'];

export interface ColorPickerProps extends Omit<Popover.Root.Props, 'children'> {
  /** The colour, when the caller holds it. Any format `parseColor` reads. */
  value?: string;
  /** The colour to begin with, when the caller does not hold it. Default `#3b82f6`. */
  defaultValue?: string;
  /** Called with the colour as `#rrggbb`, or `#rrggbbaa` when it is not opaque, as it changes. */
  onValueChange?: (value: string) => void;
  /** How the value is written in the fields, when the caller holds it. */
  format?: ColorFormat;
  /** How the value is written to begin with. Default `hex`. */
  defaultFormat?: ColorFormat;
  /** Called with the format when another is chosen. */
  onFormatChange?: (format: ColorFormat) => void;
  /** The swatches, when the caller holds them. The sphere's orbit has room for eight. */
  swatches?: readonly string[];
  /** The swatches to begin with. Default eight across the wheel and a near-black. */
  defaultSwatches?: readonly string[];
  /** Called with the swatches when the plus keeps a colour among them, newest first. */
  onSwatchesChange?: (swatches: string[]) => void;
  /** Whether the colour can be see-through: an alpha track and field. Default `true`. */
  alpha?: boolean;
  /** Names a colour, for the curve under the sphere and the swatches. Default English names by hue. */
  getName?: (hex: string) => string;
  children?: ReactNode;
}

/** Holds the colour, its format and the swatches, and opens `Content`. */
function ColorPickerRoot({
  value,
  defaultValue = '#3b82f6',
  onValueChange,
  format: formatProp,
  defaultFormat = 'hex',
  onFormatChange,
  swatches: swatchesProp,
  defaultSwatches = DEFAULT_SWATCHES,
  onSwatchesChange,
  alpha = true,
  getName,
  children,
  ...props
}: ColorPickerProps) {
  const fallback = { r: 59, g: 130, b: 246, a: 1 };
  const [held, setHeldState] = useState<Held>(() => heldOf(parseColor(value ?? defaultValue) ?? fallback));
  const [ownFormat, setOwnFormat] = useState(defaultFormat);
  const [ownSwatches, setOwnSwatches] = useState<readonly string[]>(defaultSwatches);
  const format = formatProp ?? ownFormat;
  const swatches = swatchesProp ?? ownSwatches;
  const color = colorOf(held);
  const hex = toHex(color);

  // A value from outside that is another colour moves the picker to it.
  const latest = useRef(held);
  latest.current = held;
  useEffect(() => {
    if (value === undefined) return;
    const given = parseColor(value);
    if (given && toHex(given) !== toHex(colorOf(latest.current))) setHeldState(heldOf(given, latest.current.h));
  }, [value]);

  const report = useRef(onValueChange);
  report.current = onValueChange;
  const context = useMemo<PickerContextValue>(() => {
    const setHeld = (next: Held) => {
      const was = toHex(colorOf(latest.current));
      latest.current = next;
      setHeldState(next);
      const now = toHex(colorOf(next));
      if (now !== was) report.current?.(now);
    };
    return {
      held,
      color,
      hex,
      name: getName ? getName(hex) : nameOf(color),
      format,
      setFormat(next) {
        if (formatProp === undefined) setOwnFormat(next);
        onFormatChange?.(next);
      },
      alpha,
      swatches,
      addSwatch() {
        const kept = [hex, ...swatches.filter((each) => toHex(parseColor(each) ?? fallback) !== hex)].slice(0, 8);
        if (swatchesProp === undefined) setOwnSwatches(kept);
        onSwatchesChange?.(kept);
      },
      setDisc: (h, s) => setHeld({ ...latest.current, h, s }),
      setShade: (shade) => setHeld({ ...latest.current, shade }),
      setColor: (next, hue) => setHeld(heldOf({ ...next, a: alpha ? next.a : 1 }, hue ?? latest.current.h)),
      setHeld,
    };
    // `color` and `hex` follow from `held`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held, format, formatProp, onFormatChange, alpha, swatches, swatchesProp, onSwatchesChange, getName]);

  return (
    <PickerContext.Provider value={context}>
      <Popover.Root {...props}>{children}</Popover.Root>
    </PickerContext.Provider>
  );
}
ColorPickerRoot.displayName = 'ColorPicker';

/** Reads the colour under the pointer anywhere on the screen, where the browser can. */
async function pickFromScreen(): Promise<Rgba | null> {
  const Dropper = (globalThis as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;
  if (!Dropper) return null;
  try {
    const { sRGBHex } = await new Dropper().open();
    return parseColor(sRGBHex);
  } catch {
    // Escape while picking.
    return null;
  }
}

function useCanPickFromScreen() {
  const [can, setCan] = useState(false);
  useEffect(() => setCan(typeof window !== 'undefined' && 'EyeDropper' in window), []);
  return can;
}

/** A pointer drag that reports where it is in an element, from 0 to 1 on each axis. */
function useDrag(onMove: (x: number, y: number, rect: DOMRect) => void) {
  const move = useRef(onMove);
  move.current = onMove;
  const at = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    move.current((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height, rect);
  };
  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      at(event);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) at(event);
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Field, trigger and content                                                 */
/* -------------------------------------------------------------------------- */

export interface ColorPickerFieldProps extends Omit<ComponentProps<'input'>, 'children' | 'value' | 'defaultValue'> {
  /** A `ColorPicker.Trigger`, at the field's end. */
  children?: ReactNode;
}

/** A line showing the colour, which can be typed in, with the picker's button at its end. */
function ColorPickerField({ className, children, onBlur, onKeyDown, ...props }: ColorPickerFieldProps) {
  const picker = usePicker('ColorPicker.Field');
  const slots = pickerVariants();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const next = parseBare(draft, picker.format, picker.color.a);
    if (next) picker.setColor(next);
    setDraft(null);
  };
  return (
    <div data-slot="color-picker-field" className={slots.field({ className })}>
      <span aria-hidden="true" className={slots.fieldChip()} style={{ background: picker.hex }} />
      <input
        type="text"
        aria-label="Colour"
        spellCheck={false}
        autoComplete="off"
        className={slots.fieldInput()}
        value={draft ?? formatColor(picker.color, picker.format)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={(event) => {
          commit();
          onBlur?.(event);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
          if (event.key === 'Escape' && draft !== null) {
            event.stopPropagation();
            setDraft(null);
          }
          onKeyDown?.(event);
        }}
        {...props}
      />
      {children}
    </div>
  );
}
ColorPickerField.displayName = 'ColorPicker.Field';

export interface ColorPickerTriggerProps extends Popover.Trigger.Props {
  className?: string;
}

/** The button that opens it. A chevron when it has nothing in it. */
function ColorPickerTrigger({ className, children, ...props }: ColorPickerTriggerProps) {
  return (
    <Popover.Trigger
      data-slot="color-picker-trigger"
      aria-label={children ? undefined : 'Choose a colour'}
      className={pickerVariants().trigger({ className })}
      {...props}
    >
      {children ?? <Chevron />}
    </Popover.Trigger>
  );
}
ColorPickerTrigger.displayName = 'ColorPicker.Trigger';

export interface ColorPickerContentProps extends Popover.Popup.Props {
  /** Which side of the trigger it opens on. Default `bottom`. */
  side?: Popover.Positioner.Props['side'];
  /** How it lines up with the trigger along that side. Default `center`. */
  align?: Popover.Positioner.Props['align'];
  /** The gap between the trigger and the picker, in pixels. Default `10`. */
  sideOffset?: number;
  /** Where in the document it is put. Default `document.body`. */
  container?: Popover.Portal.Props['container'];
  className?: string;
}

/** The layer the picker is in. It draws nothing of its own. */
function ColorPickerContent({
  side = 'bottom',
  align = 'center',
  sideOffset = 10,
  container,
  className,
  ...props
}: ColorPickerContentProps) {
  const slots = pickerVariants();
  return (
    <Popover.Portal container={container}>
      <Popover.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={8}
        className={slots.positioner()}
      >
        <Popover.Popup data-slot="color-picker-content" className={slots.content({ className })} {...props} />
      </Popover.Positioner>
    </Popover.Portal>
  );
}
ColorPickerContent.displayName = 'ColorPicker.Content';

/* -------------------------------------------------------------------------- */
/* Sphere                                                                     */
/* -------------------------------------------------------------------------- */

/** Room round the disc for what sits on its curve. */
const ORBIT = 54;
const PILL = 34;
const SHADE_NAMES = ['Darkest', 'Darker', 'Dark', 'As chosen', 'Light', 'Lightest'];

export interface ColorPickerSphereProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** How wide the disc is, in pixels, without what is round it. Default `232`. */
  size?: number;
  /** Whether the swatches are round its trailing side. Default `true`. */
  showSwatches?: boolean;
  /** Whether the six shades are round its lower corner. Default `true`. */
  showShades?: boolean;
}

/**
 * The colour disc as a ball, with the value, the swatches, the shades and the
 * colour's name on circles round it. Drag on the disc, or use the arrow keys:
 * left and right turn the hue, up and down move the saturation.
 */
function ColorPickerSphere({
  size = 232,
  showSwatches = true,
  showShades = true,
  className,
  style,
  ...props
}: ColorPickerSphereProps) {
  const picker = usePicker('ColorPicker.Sphere');
  const slots = pickerVariants();
  const id = useId();
  const radius = size / 2;
  const box = size + ORBIT * 2;
  const centre = box / 2;
  const { held, color, format } = picker;
  const canPick = useCanPickFromScreen();

  const drag = useDrag((x, y) => {
    const point = discAt((x - 0.5) * size, (y - 0.5) * size, radius);
    picker.setDisc(point.h, point.s);
  });

  const onDiscKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const big = event.shiftKey;
    const by = {
      ArrowLeft: [-(big ? 15 : 3), 0],
      ArrowRight: [big ? 15 : 3, 0],
      ArrowUp: [0, big ? 0.1 : 0.02],
      ArrowDown: [0, -(big ? 0.1 : 0.02)],
    }[event.key];
    if (!by) return;
    event.preventDefault();
    picker.setDisc((((held.h + by[0]!) % 360) + 360) % 360, Math.min(1, Math.max(0, held.s + by[1]!)));
  };

  /* The value, in a pill bent round the disc. */
  const input = useRef<HTMLInputElement>(null);
  const typed = useRef<SVGTextElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [widths, setWidths] = useState({ text: 68, caret: 0 });
  const shown = draft ?? formatColor(color, format);
  const pillRadius = radius + 28;
  const degrees = (pixels: number) => (pixels / pillRadius) * (180 / Math.PI);
  const measure = useCallback(() => {
    const node = typed.current;
    const caret = input.current?.selectionStart ?? 0;
    const chars = node?.getNumberOfChars() ?? 0;
    setWidths((was) => {
      const next = {
        text: node?.getComputedTextLength() ?? 68,
        caret: node && caret > 0 && chars > 0 ? node.getSubStringLength(0, Math.min(caret, chars)) : 0,
      };
      return was.text === next.text && was.caret === next.caret ? was : next;
    });
  }, []);
  useIsomorphicLayoutEffect(measure, [measure, shown]);

  const inset = 25;
  // At least the 64 degrees of arc the value is drawn on, so the pill does not jump as it is typed in.
  const length = Math.max((64 / 180) * Math.PI * pillRadius, inset + widths.text + 12);
  const from = 225 - degrees(length) / 2;
  const to = 225 + degrees(length) / 2;
  const dropperAt = onCircle(centre, pillRadius, from + degrees(5));
  const caretAt = from + degrees(inset + widths.caret + 1);
  const caretIn = onCircle(centre, pillRadius - 9, caretAt);
  const caretOut = onCircle(centre, pillRadius + 9, caretAt);
  const pillMiddle = onCircle(centre, pillRadius, 225);

  const commit = () => {
    if (draft === null) return;
    const next = parseBare(draft, format, color.a);
    if (next) picker.setColor(next);
    setDraft(null);
  };

  const thumb = discPoint(held.h, held.s, radius);
  const base = hsvToRgb({ h: held.h, s: held.s, v: 1, a: 1 });
  const chosenShade = SHADES.findIndex((shade) => Math.abs(shade - held.shade) < 0.06);

  return (
    <div
      data-slot="color-picker-sphere"
      className={slots.sphere({ className })}
      style={{ width: box, height: box, ...style }}
      {...props}
    >
      <div
        role="slider"
        tabIndex={0}
        aria-label="Hue and saturation"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(held.h)}
        aria-valuetext={`${picker.name}, hue ${Math.round(held.h)} degrees, saturation ${Math.round(held.s * 100)}%`}
        className={slots.disc()}
        style={{
          left: ORBIT,
          top: ORBIT,
          width: size,
          height: size,
          background: `radial-gradient(circle, rgb(0 0 0 / 0) 58%, rgb(0 0 0 / 0.22) 100%), radial-gradient(circle, #fff 0%, rgb(255 255 255 / 0) 70%), conic-gradient(from 0deg, ${HUES})`,
        }}
        onKeyDown={onDiscKey}
        {...drag}
      >
        <span
          aria-hidden="true"
          className={slots.thumb()}
          style={{
            width: 24,
            height: 24,
            left: radius + thumb.x - 12,
            top: radius + thumb.y - 12,
            background: picker.hex,
          }}
        />
      </div>

      <svg
        aria-hidden="true"
        width={box}
        height={box}
        viewBox={`0 0 ${box} ${box}`}
        className="pointer-events-none absolute inset-0"
      >
        <defs>
          <path id={`${id}-value`} d={arcPath(centre, pillRadius, from, Math.min(from + 175, 360))} />
          <path id={`${id}-name`} d={arcPath(centre, radius + 24, 140, 40, true)} />
        </defs>
        <path
          d={arcPath(centre, pillRadius, from, to)}
          fill="none"
          strokeWidth={PILL + 2}
          strokeLinecap="round"
          className={focused ? 'stroke-info' : 'stroke-border'}
        />
        <path
          d={arcPath(centre, pillRadius, from, to)}
          fill="none"
          strokeWidth={PILL}
          strokeLinecap="round"
          className="stroke-popover"
        />
        <g
          transform={`translate(${dropperAt.x} ${dropperAt.y}) rotate(${from + 95}) translate(-7.5 -7.5) scale(0.625)`}
          className="text-muted-foreground"
        >
          <EyedropperPaths />
        </g>
        <text ref={typed} dominantBaseline="central" className={slots.arcText()}>
          <textPath href={`#${id}-value`} startOffset={inset}>
            {shown}
          </textPath>
        </text>
        {focused ? (
          <line
            x1={caretIn.x}
            y1={caretIn.y}
            x2={caretOut.x}
            y2={caretOut.y}
            strokeWidth="1.75"
            strokeLinecap="round"
            className="stroke-info"
          >
            <animate attributeName="opacity" values="1;1;0;0" dur="1.1s" repeatCount="indefinite" />
          </line>
        ) : null}
        <text dominantBaseline="central" textAnchor="middle" className={slots.arcName()}>
          <textPath href={`#${id}-name`} startOffset="50%">
            {picker.name}
          </textPath>
        </text>
      </svg>

      <input
        ref={input}
        type="text"
        aria-label={`Colour, as ${format.toUpperCase()}`}
        autoComplete="off"
        spellCheck={false}
        value={shown}
        maxLength={40}
        onChange={(event) => setDraft(event.target.value)}
        onSelect={measure}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          commit();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
          if (event.key === 'Escape' && draft !== null) {
            event.preventDefault();
            event.stopPropagation();
            setDraft(null);
          }
        }}
        className={slots.arcInput()}
        style={{
          left: pillMiddle.x,
          top: pillMiddle.y,
          width: length + PILL,
          height: PILL + 8,
          transform: 'translate(-50%,-50%) rotate(-45deg)',
        }}
      />
      {canPick ? (
        <button
          type="button"
          aria-label="Pick a colour from the screen"
          title="Pick from the screen"
          className={slots.eyedropper()}
          style={{ left: dropperAt.x, top: dropperAt.y }}
          onClick={async () => {
            const next = await pickFromScreen();
            if (next) picker.setColor({ ...next, a: color.a });
          }}
        />
      ) : null}

      {showSwatches ? (
        <div role="toolbar" aria-label="Swatches" aria-orientation="vertical">
          {picker.swatches.slice(0, 8).map((swatch, index) => {
            const parsed = parseColor(swatch);
            if (!parsed) return null;
            const p = onCircle(centre, radius + 32, -56 + index * 13.5);
            const on = toHex(parsed) === picker.hex;
            return (
              <button
                key={`${swatch}-${index}`}
                type="button"
                aria-pressed={on}
                aria-label={`${nameOf(parsed)}, ${formatColor(parsed, 'hex')}`}
                title={formatColor(parsed, 'hex')}
                className={slots.swatch()}
                style={{ left: p.x, top: p.y, '--swatch': swatch } as CSSProperties}
                onClick={() => picker.setColor(parsed)}
              />
            );
          })}
          {(() => {
            const p = onCircle(centre, radius + 32, -56 + Math.min(8, picker.swatches.length) * 13.5);
            return (
              <button
                type="button"
                aria-label="Keep this colour among the swatches"
                title="Keep this colour"
                className={slots.add()}
                style={{ left: p.x, top: p.y }}
                onClick={picker.addSwatch}
              >
                <Plus />
              </button>
            );
          })()}
        </div>
      ) : null}

      {showShades ? (
        <div role="radiogroup" aria-label="Brightness">
          {SHADES.map((shade, index) => {
            const p = onCircle(centre, radius + 26, 178 - index * 8.5);
            const on = index === chosenShade;
            const focusable = on || (chosenShade < 0 && index === 3);
            return (
              <button
                key={shade}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={SHADE_NAMES[index]}
                tabIndex={focusable ? 0 : -1}
                className={slots.shade()}
                style={{ left: p.x, top: p.y, '--shade': toHex(shadeOf(base, shade)) } as CSSProperties}
                onClick={() => picker.setShade(shade)}
                onKeyDown={(event) => {
                  const by = { ArrowRight: -1, ArrowDown: -1, ArrowLeft: 1, ArrowUp: 1 }[event.key];
                  if (!by) return;
                  event.preventDefault();
                  const next = Math.min(SHADES.length - 1, Math.max(0, index + by));
                  picker.setShade(SHADES[next]!);
                  const group = event.currentTarget.parentElement;
                  (group?.children[next] as HTMLElement | undefined)?.focus();
                }}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
ColorPickerSphere.displayName = 'ColorPicker.Sphere';

/* -------------------------------------------------------------------------- */
/* Fan                                                                        */
/* -------------------------------------------------------------------------- */

/** Where the chosen hue sits on the half disc, in degrees clockwise from the top. */
const FAN_REST = -60;

export interface ColorPickerFanProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** How wide it is, in pixels. It is a little over half as tall. Default `300`. */
  size?: number;
}

/**
 * Half the disc, rising out of a value bar, for where there is less height.
 * Press or drag on it to choose; wheel it, or use the left and right arrows,
 * to turn the rest of the hues into view.
 */
function ColorPickerFan({ size = 300, className, style, ...props }: ColorPickerFanProps) {
  const picker = usePicker('ColorPicker.Fan');
  const slots = pickerVariants();
  const { held, color, format } = picker;
  const R = size / 2 - 10;
  const outer = R + 8;
  const discR = R - 6;
  const [turn, setTurn] = useState(() => FAN_REST - held.h);

  // A hue chosen elsewhere that would be under the bar is turned up into view.
  useEffect(() => {
    const at = ((((held.h + turn) % 360) + 540) % 360) - 180;
    if (Math.abs(at) > 82) setTurn(FAN_REST - held.h);
    // Only the hue moving should turn it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held.h]);

  const drag = useDrag((x, y, rect) => {
    const px = x * rect.width - size / 2;
    const py = y * rect.height - outer;
    const point = discAt(px, Math.min(py, -1), discR, turn);
    picker.setDisc(point.h, point.s);
  });

  const thumb = discPoint(held.h, held.s, discR, turn);
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const next = parseBare(draft, format, color.a);
    if (next) picker.setColor(next);
    setDraft(null);
  };
  const nextFormat = FORMATS[(FORMATS.indexOf(format) + 1) % FORMATS.length]!;

  return (
    <div data-slot="color-picker-fan" className={slots.fan({ className })} style={{ width: size, ...style }} {...props}>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Hue and saturation"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(held.h)}
        aria-valuetext={`${picker.name}, hue ${Math.round(held.h)} degrees, saturation ${Math.round(held.s * 100)}%`}
        className={slots.fanArch()}
        style={{ width: size, height: outer }}
        onWheel={(event) => setTurn((was) => was - Math.sign(event.deltaY || event.deltaX) * 6)}
        onKeyDown={(event) => {
          const by = { ArrowLeft: -3, ArrowRight: 3 }[event.key];
          const up = { ArrowUp: 0.02, ArrowDown: -0.02 }[event.key];
          if (by === undefined && up === undefined) return;
          event.preventDefault();
          if (by !== undefined) {
            const h = (((held.h + by * (event.shiftKey ? 5 : 1)) % 360) + 360) % 360;
            picker.setDisc(h, held.s);
            setTurn(FAN_REST - h);
          } else picker.setDisc(held.h, Math.min(1, Math.max(0, held.s + up!)));
        }}
        {...drag}
      >
        <span
          aria-hidden="true"
          className={slots.fanSkin()}
          style={{ left: size / 2 - outer, top: 0, width: outer * 2, height: outer * 2 }}
        />
        <span
          aria-hidden="true"
          className={slots.fanDisc()}
          style={{
            left: size / 2 - discR,
            top: outer - discR,
            width: discR * 2,
            height: discR * 2,
            background: `radial-gradient(circle, #fff 0%, rgb(255 255 255 / 0) 70%), conic-gradient(from ${turn}deg, ${HUES})`,
          }}
        />
        <span aria-hidden="true" className={slots.fanHub()} style={{ left: size / 2 - 34, top: outer - 34 }} />
        <span
          aria-hidden="true"
          className={slots.fanChip()}
          style={{ left: size / 2 - 20, top: outer - 26, background: picker.hex }}
        />
        <span
          aria-hidden="true"
          className={slots.fanThumb()}
          style={{ left: size / 2 + thumb.x, top: outer + thumb.y, background: picker.hex }}
        />
      </div>
      <div className={slots.fanBar()} style={{ width: size }}>
        <Palette />
        <input
          type="text"
          aria-label={`Colour, as ${format.toUpperCase()}`}
          spellCheck={false}
          autoComplete="off"
          className={slots.fanInput()}
          value={draft ?? formatColor({ ...color, a: 1 }, format)}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit();
            if (event.key === 'Escape' && draft !== null) {
              event.stopPropagation();
              setDraft(null);
            }
          }}
        />
        {picker.alpha ? <span className={slots.fanAlpha()}>{Math.round(color.a * 100)}%</span> : null}
        <button
          type="button"
          aria-label={`Write it as ${nextFormat.toUpperCase()}`}
          className={slots.format()}
          onClick={() => picker.setFormat(nextFormat)}
        >
          {format}
        </button>
      </div>
    </div>
  );
}
ColorPickerFan.displayName = 'ColorPicker.Fan';

/* -------------------------------------------------------------------------- */
/* Panel                                                                      */
/* -------------------------------------------------------------------------- */

export interface ColorPickerPanelProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Whether the swatches are under the fields. Default `true`. */
  showSwatches?: boolean;
}

/** A square for saturation and brightness, hue and alpha tracks, fields and swatches, for a form. */
function ColorPickerPanel({ showSwatches = true, className, ...props }: ColorPickerPanelProps) {
  const picker = usePicker('ColorPicker.Panel');
  const slots = pickerVariants();
  const { held, color, format } = picker;
  const hsv = rgbToHsv(color);
  const s = hsv.v === 0 ? held.s : hsv.s;
  const canPick = useCanPickFromScreen();
  const setHsv = (next: { h?: number; s?: number; v?: number; a?: number }) =>
    picker.setColor(
      hsvToRgb({ h: next.h ?? held.h, s: next.s ?? s, v: next.v ?? hsv.v, a: next.a ?? color.a }),
      next.h ?? held.h,
    );

  const area = useDrag((x, y) => setHsv({ s: Math.min(1, Math.max(0, x)), v: 1 - Math.min(1, Math.max(0, y)) }));
  const hue = useDrag((x) => {
    const h = Math.min(359.9, Math.max(0, x * 360));
    picker.setHeld({ ...held, h });
  });
  const alpha = useDrag((x) => picker.setHeld({ ...held, a: Math.round(Math.min(1, Math.max(0, x)) * 100) / 100 }));

  const [draft, setDraft] = useState<string | null>(null);
  const [alphaDraft, setAlphaDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const next = parseBare(draft, format, color.a);
    if (next) picker.setColor(next);
    setDraft(null);
  };
  const commitAlpha = () => {
    if (alphaDraft === null) return;
    const value = parseFloat(alphaDraft);
    if (!Number.isNaN(value)) picker.setHeld({ ...held, a: Math.min(100, Math.max(0, value)) / 100 });
    setAlphaDraft(null);
  };
  const keys = (step: (by: number) => void) => (event: KeyboardEvent<HTMLElement>) => {
    const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    step(by * (event.shiftKey ? 10 : 1));
  };

  return (
    <div data-slot="color-picker-panel" className={slots.panel({ className })} {...props}>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.v * 100)}
        aria-valuetext={`Saturation ${Math.round(s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
        className={slots.area()}
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${toHex(hsvToRgb({ h: held.h, s: 1, v: 1, a: 1 }))})`,
        }}
        onKeyDown={(event) => {
          const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
          if (!by) return;
          event.preventDefault();
          const step = event.shiftKey ? 0.1 : 0.01;
          setHsv({
            s: Math.min(1, Math.max(0, s + by[0]! * step)),
            v: Math.min(1, Math.max(0, hsv.v + by[1]! * step)),
          });
        }}
        {...area}
      >
        <span
          aria-hidden="true"
          className={slots.areaThumb()}
          style={{ left: `${s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: toHex({ ...color, a: 1 }) }}
        />
      </div>
      <div className={slots.tools()}>
        <button
          type="button"
          aria-label="Pick a colour from the screen"
          title="Pick from the screen"
          disabled={!canPick}
          className={slots.tool()}
          onClick={async () => {
            const next = await pickFromScreen();
            if (next) picker.setColor({ ...next, a: color.a });
          }}
        >
          <Eyedropper />
        </button>
        <div className={slots.tracks()}>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Hue"
            aria-valuemin={0}
            aria-valuemax={360}
            aria-valuenow={Math.round(held.h)}
            className={slots.track()}
            style={{ background: `linear-gradient(to right, ${HUES})` }}
            onKeyDown={keys((by) => picker.setHeld({ ...held, h: (((held.h + by) % 360) + 360) % 360 }))}
            {...hue}
          >
            <span aria-hidden="true" className={slots.trackThumb()} style={{ left: `${(held.h / 360) * 100}%` }} />
          </div>
          {picker.alpha ? (
            <div
              role="slider"
              tabIndex={0}
              aria-label="Alpha"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(color.a * 100)}
              aria-valuetext={`${Math.round(color.a * 100)}%`}
              className={slots.track()}
              style={{ background: `linear-gradient(to right, transparent, ${toHex({ ...color, a: 1 })}), ${CHECKER}` }}
              onKeyDown={keys((by) =>
                picker.setHeld({ ...held, a: Math.round(Math.min(1, Math.max(0, held.a + by / 100)) * 100) / 100 }),
              )}
              {...alpha}
            >
              <span aria-hidden="true" className={slots.trackThumb()} style={{ left: `${color.a * 100}%` }} />
            </div>
          ) : null}
        </div>
      </div>
      <div className={slots.inputs()}>
        <label className={slots.select()}>
          <span className="sr-only">Format</span>
          <select
            value={format}
            onChange={(event) => picker.setFormat(event.target.value as ColorFormat)}
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            {FORMATS.map((each) => (
              <option key={each} value={each}>
                {each.toUpperCase()}
              </option>
            ))}
          </select>
          {format}
          <Chevron />
        </label>
        <input
          type="text"
          aria-label={`Colour, as ${format.toUpperCase()}`}
          spellCheck={false}
          autoComplete="off"
          className={slots.input({ className: 'flex-1' })}
          value={draft ?? formatBare(color, format)}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit();
            if (event.key === 'Escape' && draft !== null) {
              event.stopPropagation();
              setDraft(null);
            }
          }}
        />
        {picker.alpha ? (
          <input
            type="text"
            inputMode="numeric"
            aria-label="Alpha, in per cent"
            className={slots.input({ className: 'w-[52px] px-2' })}
            value={alphaDraft ?? `${Math.round(color.a * 100)}%`}
            onChange={(event) => setAlphaDraft(event.target.value)}
            onBlur={commitAlpha}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commitAlpha();
            }}
          />
        ) : null}
      </div>
      {showSwatches && picker.swatches.length > 0 ? (
        <div role="toolbar" aria-label="Swatches" className={slots.grid()}>
          {picker.swatches.map((swatch, index) => {
            const parsed = parseColor(swatch);
            if (!parsed) return null;
            return (
              <button
                key={`${swatch}-${index}`}
                type="button"
                aria-pressed={toHex(parsed) === picker.hex}
                aria-label={`${nameOf(parsed)}, ${formatColor(parsed, 'hex')}`}
                title={formatColor(parsed, 'hex')}
                className={slots.gridSwatch()}
                style={{ background: swatch, '--swatch': swatch } as CSSProperties}
                onClick={() => picker.setColor(parsed)}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
ColorPickerPanel.displayName = 'ColorPicker.Panel';

/* -------------------------------------------------------------------------- */
/* Swatches                                                                   */
/* -------------------------------------------------------------------------- */

/** How wide a swatch is by how far it is from the one pointed at. */
const GROWN = [36, 28, 22];
const REST = 20;

export interface ColorPickerSwatchesProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The colours in the row. Default the picker's swatches, less the last. */
  colors?: readonly string[];
  /** A `ColorPicker.Trigger` for the rest, after a rule. */
  children?: ReactNode;
}

/** A row of the usual few, each growing as the pointer nears it, with a way to the rest at its end. */
function ColorPickerSwatches({ colors, className, children, ...props }: ColorPickerSwatchesProps) {
  const picker = usePicker('ColorPicker.Swatches');
  const slots = pickerVariants();
  const [over, setOver] = useState<number | null>(null);
  const list = colors ?? picker.swatches.slice(0, 7);
  return (
    <div
      role="toolbar"
      aria-label="Swatches"
      data-slot="color-picker-swatches"
      className={slots.row({ className })}
      onPointerLeave={() => setOver(null)}
      {...props}
    >
      {list.map((swatch, index) => {
        const parsed = parseColor(swatch);
        if (!parsed) return null;
        const away = over === null ? 9 : Math.abs(over - index);
        const dot = GROWN[away] ?? REST;
        const name = nameOf(parsed);
        return (
          <button
            key={`${swatch}-${index}`}
            type="button"
            aria-pressed={toHex(parsed) === picker.hex}
            aria-label={`${name}, ${formatColor(parsed, 'hex')}`}
            className={slots.rowItem()}
            style={{ width: dot + 10, height: dot + 10, '--swatch': swatch } as CSSProperties}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setOver(index)}
            onFocus={(event) => event.currentTarget.matches(':focus-visible') && setOver(index)}
            onBlur={() => setOver(null)}
            onClick={() => picker.setColor(parsed)}
          >
            <span aria-hidden="true" className={slots.rowDot()} style={{ width: dot, height: dot }} />
            {away === 0 ? (
              <span aria-hidden="true" className={slots.rowName()}>
                {name}
              </span>
            ) : null}
          </button>
        );
      })}
      {children ? (
        <>
          <span aria-hidden="true" className={slots.rowSeparator()} />
          {children}
        </>
      ) : null}
    </div>
  );
}
ColorPickerSwatches.displayName = 'ColorPicker.Swatches';

/** The plus at the end of `Swatches`: a `Trigger` with the plus in it. */
function ColorPickerMore({ className, ...props }: ColorPickerTriggerProps) {
  return (
    <ColorPickerTrigger aria-label="More colours" className={className} {...props}>
      <Plus />
    </ColorPickerTrigger>
  );
}
ColorPickerMore.displayName = 'ColorPicker.More';

export const ColorPicker = Object.assign(ColorPickerRoot, {
  Field: ColorPickerField,
  Trigger: ColorPickerTrigger,
  More: ColorPickerMore,
  Content: ColorPickerContent,
  Sphere: ColorPickerSphere,
  Fan: ColorPickerFan,
  Panel: ColorPickerPanel,
  Swatches: ColorPickerSwatches,
});

export {
  ColorPickerField,
  ColorPickerTrigger,
  ColorPickerMore,
  ColorPickerContent,
  ColorPickerSphere,
  ColorPickerFan,
  ColorPickerPanel,
  ColorPickerSwatches,
};
