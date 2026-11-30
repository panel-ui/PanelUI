'use client';

/**
 * EmojiPicker — chooses an emoji, from a sphere of all of them that turns
 * under the hand.
 *
 * ```tsx
 * <EmojiPicker onSelect={({ emoji }) => setText(text + emoji)}>
 *   <EmojiPicker.Field value={text} onChange={…} placeholder="Message">
 *     <EmojiPicker.Trigger />
 *   </EmojiPicker.Field>
 *   <EmojiPicker.Content>
 *     <EmojiPicker.Sphere />
 *   </EmojiPicker.Content>
 * </EmojiPicker>
 * ```
 *
 * ## A sphere instead of a scroll
 *
 * A grid of sixteen hundred emoji is a long scroll with no sense of where you
 * are in it. On the sphere the ones near the middle are large and the ones at
 * the edge say there is more that way, and a flick goes a long way. It is
 * endless, so the last category is one turn back from the first.
 *
 * ## Only what faces the reader
 *
 * The sphere is a window on a list. The cells facing the reader are drawn and
 * no others, about a hundred whatever the length of the list, and as it turns
 * the ones going over the edge come back in on the other side with something
 * else in them. They are moved without rendering.
 *
 * ## Everything round it is on its curve
 *
 * The search, the categories, the skin tones and the name of the emoji under
 * the pointer all sit on circles about the sphere, so the picker is one round
 * object and needs no panel behind it.
 *
 * ## Five ways to pick
 *
 * `Sphere` for all of them. `Fan` for all of them in half the height, rising
 * out of a search bar. `Panel` for a grid with categories and a preview,
 * where there is a form to sit in. `Reactions` for a row of the usual few.
 * `Dial` for eight in a ring round a button, chosen by direction.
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
  type ReactNode,
} from 'react';
import { tv } from 'tailwind-variants';
import { EMOJI_DATA } from './emojis';
import {
  REACH,
  ROWS,
  STEP,
  arcPath,
  cellOf,
  columnsFor,
  follow,
  indexAt,
  nearestColumn,
  onCircle,
  parseLine,
  placeOf,
  search,
  withTone,
  wrap,
  type EmojiEntry,
} from './sphere';

export type { EmojiEntry } from './sphere';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const pickerVariants = tv({
  slots: {
    field: [
      'flex h-12 w-full min-w-0 items-center gap-1 rounded-full bg-muted ps-5 pe-1.5 text-[0.9375rem] transition-shadow',
      'focus-within:ring-2 focus-within:ring-ring/50',
    ],
    fieldInput: 'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground',
    trigger: [
      'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none',
      'transition-[background-color,color,scale] duration-150 hover:bg-foreground/[0.07] hover:text-foreground active:scale-90 data-popup-open:bg-foreground/[0.1] data-popup-open:text-foreground',
      'focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-5',
    ],
    positioner: 'z-50 outline-none',
    content: [
      'origin-(--transform-origin) outline-none transition-[opacity,scale] duration-[380ms] ease-[cubic-bezier(0.23,1.1,0.32,1)]',
      'data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-75 data-ending-style:opacity-0 data-ending-style:duration-150 motion-reduce:transition-none',
    ],
    sphere: 'relative select-none',
    ball: [
      'absolute touch-none cursor-grab rounded-full outline-none active:cursor-grabbing',
      // The page is hidden behind it and darkens towards its edge, so it reads as solid.
      'bg-background shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45)]',
    ],
    cell: 'pointer-events-none absolute left-1/2 top-1/2 flex items-center justify-center leading-none will-change-transform [backface-visibility:hidden]',
    chip: 'pointer-events-none absolute left-1/2 top-1/2 rounded-[28%] bg-foreground/[0.1] opacity-0 data-ring:bg-info/12 data-ring:ring-2 data-ring:ring-info',
    arcInput: 'absolute cursor-text bg-transparent p-0 text-transparent caret-transparent opacity-0 outline-none',
    arcText: 'fill-foreground text-[0.875rem] font-medium',
    arcHint: 'fill-muted-foreground text-[0.875rem]',
    arcName: 'fill-muted-foreground text-[0.8125rem] font-medium',
    dialButton: [
      'absolute flex size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[0.9375rem] leading-none outline-none grayscale',
      'opacity-55 transition-[opacity,scale,filter,background-color] duration-200 hover:opacity-100 hover:grayscale-0 focus-visible:ring-2 focus-visible:ring-ring',
      'aria-pressed:scale-125 aria-pressed:bg-muted aria-pressed:opacity-100 aria-pressed:grayscale-0 motion-reduce:transition-none',
    ],
    toneButton: [
      'absolute flex size-5 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full outline-none',
      'after:size-2.5 after:rounded-full after:bg-(--tone) after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)] after:transition-[scale,box-shadow] after:duration-200 after:content-[""] hover:after:scale-125',
      'aria-checked:after:scale-[1.5] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:after:transition-none',
    ],
    fan: 'relative flex select-none flex-col items-center',
    fanArch: 'relative touch-none cursor-grab overflow-hidden active:cursor-grabbing',
    fanSkin: 'absolute inset-x-0 top-0 aspect-square rounded-full border bg-popover',
    fanHub: 'absolute rounded-full border bg-muted',
    fanHubGlyph: 'pointer-events-none absolute -translate-x-1/2 leading-none',
    fanCell:
      'pointer-events-none absolute left-0 top-0 flex items-center justify-center leading-none will-change-transform',
    fanChip:
      'pointer-events-none absolute left-0 top-0 rounded-[30%] bg-foreground/[0.1] opacity-0 transition-opacity duration-100',
    fanTab: [
      'absolute flex size-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[0.8125rem] leading-none outline-none grayscale',
      'opacity-50 transition-[opacity,filter,scale] duration-150 hover:opacity-100 hover:grayscale-0 focus-visible:ring-2 focus-visible:ring-ring',
      'aria-pressed:scale-125 aria-pressed:opacity-100 aria-pressed:grayscale-0',
    ],
    fanBar: [
      'relative z-10 -mt-px flex h-12 items-center gap-2 rounded-full border bg-popover ps-4 pe-1.5 text-sm text-popover-foreground shadow-lg shadow-black/10 transition-[border-color,box-shadow]',
      'focus-within:border-info focus-within:ring-[3px] focus-within:ring-info/20 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground',
    ],
    fanNote: 'max-w-36 shrink-0 truncate text-xs text-muted-foreground',
    fanTone: [
      'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-lg leading-none outline-none transition-[background-color,scale] hover:bg-foreground/[0.07] active:scale-90 focus-visible:ring-2 focus-visible:ring-ring',
    ],
    panel:
      'flex h-[26rem] w-[21rem] max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-xl shadow-black/10',
    panelSearch: [
      'm-2 flex h-10 items-center gap-2 rounded-xl border bg-background px-3 text-sm transition-[border-color,box-shadow] focus-within:border-info focus-within:ring-[3px] focus-within:ring-info/20 dark:bg-input/30',
      '[&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground',
    ],
    panelInput: 'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground/80',
    panelList:
      'min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 outline-none [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]',
    panelSection: '[contain-intrinsic-size:auto_20rem] [content-visibility:auto]',
    panelHeading: 'sticky top-0 z-10 bg-popover/95 px-1.5 py-1.5 text-xs font-medium text-muted-foreground',
    panelGrid: 'grid grid-cols-8',
    panelCell:
      'flex aspect-square cursor-pointer items-center justify-center rounded-lg text-[1.375rem] leading-none outline-none transition-[scale] duration-100 active:scale-90 data-active:bg-accent',
    panelEmpty: 'px-3 py-10 text-center text-sm text-muted-foreground',
    panelTabs: 'flex items-center justify-between border-t px-2 py-1.5',
    panelTab:
      'flex size-8 cursor-pointer items-center justify-center rounded-lg text-base leading-none outline-none grayscale opacity-60 transition-[opacity,filter,background-color] hover:opacity-100 hover:grayscale-0 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-accent aria-pressed:opacity-100 aria-pressed:grayscale-0',
    preview: 'flex h-12 items-center gap-3 border-t bg-muted/50 px-3.5',
    previewGlyph: 'text-2xl leading-none',
    previewName: 'min-w-0 flex-1 truncate text-[0.8125rem] first-letter:uppercase',
    tones: 'flex items-center',
    reactions: [
      'inline-flex items-end gap-0.5 rounded-full border bg-popover p-1 text-popover-foreground shadow-lg shadow-black/10',
    ],
    reaction: [
      'relative flex size-10 origin-bottom cursor-pointer items-center justify-center rounded-full text-[1.375rem] leading-none outline-none',
      'transition-[scale,translate,background-color] duration-200 ease-[cubic-bezier(0.3,1.5,0.5,1)] hover:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-info/14 motion-reduce:transition-none',
    ],
    reactionSeparator: 'mx-0.5 h-6 w-px self-center bg-border',
    dial: 'relative rounded-full outline-none',
    dialDisc: 'absolute inset-0 rounded-full border bg-popover shadow-xl shadow-black/10',
    dialWedge: 'pointer-events-none absolute inset-0 size-full text-foreground/[0.07]',
    dialItem: [
      'absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-2xl leading-none outline-none',
      'transition-[margin,scale,opacity] duration-[420ms] ease-[cubic-bezier(0.25,1.35,0.4,1)] starting:m-0! starting:scale-50 starting:opacity-0 data-active:scale-[1.3] motion-reduce:transition-none',
    ],
    dialMiddle:
      'absolute left-1/2 top-1/2 flex size-18 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-muted px-2 text-center text-[0.6875rem] leading-tight text-balance text-muted-foreground',
  },
});

/* -------------------------------------------------------------------------- */
/* Root                                                                       */
/* -------------------------------------------------------------------------- */

export interface EmojiCategory {
  /** Its id. */
  value: string;
  /** Its name: "Food". */
  label: string;
  /** The emoji that stands for it. */
  icon: string;
  /** Its emoji, in the order they are shown. */
  emojis: readonly EmojiEntry[];
}

export interface EmojiChoice {
  /** The emoji, in the chosen skin tone. */
  emoji: string;
  /** Its name: "waving hand". */
  name: string;
}

interface PickerContextValue {
  categories: readonly EmojiCategory[];
  entries: readonly EmojiEntry[];
  /** Where each category begins in `entries`. */
  starts: readonly number[];
  tone: number;
  setTone: (tone: number) => void;
  choose: (entry: EmojiEntry, from?: DOMRect) => void;
  open: boolean;
  /** Where a chosen emoji flies to. */
  target: { current: HTMLElement | null };
}

const PickerContext = createContext<PickerContextValue | null>(null);

function usePicker(part: string) {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`${part} must be used inside <EmojiPicker>.`);
  return picker;
}

let built: readonly EmojiCategory[] | null = null;

/** Unicode's emoji, parsed the first time a picker needs them. */
function unicode(): readonly EmojiCategory[] {
  built ??= EMOJI_DATA.map(([value, label, icon, lines]) => ({
    value,
    label,
    icon,
    emojis: lines.split('\n').map(parseLine),
  }));
  return built;
}

export interface EmojiPickerProps extends Omit<Popover.Root.Props, 'children' | 'onSelect'> {
  /** Called with the emoji and its name when one is chosen. The picker stays open. */
  onSelect?: (choice: EmojiChoice) => void;
  /** The emoji to offer, by category. Default Unicode's, with English names. */
  categories?: readonly EmojiCategory[];
  /** The skin tone, from 0 for none to 5, when the caller holds it. */
  tone?: number;
  /** The skin tone to begin with, when the caller does not hold it. Default `0`. */
  defaultTone?: number;
  /** Called with the skin tone when another is chosen. */
  onToneChange?: (tone: number) => void;
  /** The emoji used lately, newest first, when the caller holds them. They come first. */
  recents?: readonly string[];
  /** The emoji used lately to begin with. */
  defaultRecents?: readonly string[];
  /** Called with the emoji used lately, newest first, when one is chosen. */
  onRecentsChange?: (recents: string[]) => void;
  children?: ReactNode;
}

/** How many of the emoji used lately are kept: the first two columns of the sphere. */
const KEPT = ROWS * 2;

/** Holds the emoji, the skin tone and the ones used lately, and opens `Content`. */
function EmojiPickerRoot({
  onSelect,
  categories: given,
  tone: toneProp,
  defaultTone = 0,
  onToneChange,
  recents: recentsProp,
  defaultRecents = [],
  onRecentsChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
  ...props
}: EmojiPickerProps) {
  const [ownTone, setOwnTone] = useState(defaultTone);
  const [ownRecents, setOwnRecents] = useState<readonly string[]>(defaultRecents);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const tone = toneProp ?? ownTone;
  const recents = recentsProp ?? ownRecents;
  const open = openProp ?? ownOpen;
  const target = useRef<HTMLElement | null>(null);

  // Read when it opens, so the list does not move under the pointer as it is used.
  const [shelf, setShelf] = useState<readonly string[]>(recents);
  const latest = useRef(recents);
  latest.current = recents;
  useEffect(() => {
    if (open) setShelf(latest.current);
  }, [open]);

  const categories = useMemo<readonly EmojiCategory[]>(() => {
    const base = given ?? unicode();
    if (shelf.length === 0) return base;
    const all = base.flatMap((category) => category.emojis);
    const found = shelf.flatMap((emoji) => {
      // What was used may carry a tone, so it is matched without one.
      const plain = emoji.replace(/[\u{1F3FB}-\u{1F3FF}]/gu, '');
      const entry = all.find((each) => each.emoji === emoji || each.emoji.replace(/️/g, '') === plain.replace(/️/g, ''));
      return entry ? [{ ...entry, emoji: entry.emoji }] : [];
    });
    if (found.length === 0) return base;
    return [{ value: 'recent', label: 'Recent', icon: '🕘', emojis: found.slice(0, KEPT) }, ...base];
  }, [given, shelf]);

  const context = useMemo<PickerContextValue>(() => {
    const starts: number[] = [];
    const entries: EmojiEntry[] = [];
    for (const category of categories) {
      starts.push(entries.length);
      entries.push(...category.emojis);
    }
    return {
      categories,
      entries,
      starts,
      tone,
      setTone(next) {
        if (toneProp === undefined) setOwnTone(next);
        onToneChange?.(next);
      },
      choose(entry, from) {
        const emoji = withTone(entry, tone);
        const next = [emoji, ...latest.current.filter((each) => each !== emoji)].slice(0, KEPT);
        if (recentsProp === undefined) setOwnRecents(next);
        onRecentsChange?.(next);
        if (from && target.current) fly(emoji, from, target.current);
        onSelect?.({ emoji, name: entry.name });
      },
      open,
      target,
    };
  }, [categories, tone, toneProp, onToneChange, recentsProp, onRecentsChange, onSelect, open]);

  return (
    <PickerContext.Provider value={context}>
      <Popover.Root
        open={open}
        onOpenChange={(next, details) => {
          if (openProp === undefined) setOwnOpen(next);
          onOpenChange?.(next, details);
        }}
        {...props}
      >
        {children}
      </Popover.Root>
    </PickerContext.Provider>
  );
}
EmojiPickerRoot.displayName = 'EmojiPicker';

/** Sends a copy of an emoji from where it was chosen to where it is going. */
function fly(emoji: string, from: DOMRect, target: HTMLElement) {
  if (typeof target.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const to = target.getBoundingClientRect();
  const node = document.createElement('span');
  node.textContent = emoji;
  node.setAttribute('aria-hidden', 'true');
  node.style.cssText = `position:fixed;left:${from.left + from.width / 2}px;top:${from.top + from.height / 2}px;font-size:28px;line-height:1;pointer-events:none;z-index:2147483647;margin:-14px 0 0 -14px;will-change:transform`;
  document.body.append(node);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  // Two thirds of the way across while it is still above both ends, so it comes down into the field.
  const rise = Math.min(0, dy) - 46;
  const flight = node.animate(
    [
      { transform: 'translate(0,0) scale(1.2)', opacity: 1, easing: 'cubic-bezier(0.2,0.6,0.4,1)' },
      {
        transform: `translate(${dx * 0.42}px,${rise}px) scale(1.25)`,
        opacity: 1,
        offset: 0.42,
        easing: 'cubic-bezier(0.5,0,0.9,0.5)',
      },
      { transform: `translate(${dx}px,${dy}px) scale(0.55)`, opacity: 0.2 },
    ],
    { duration: 460 }
  );
  flight.onfinish = () => node.remove();
  flight.oncancel = () => node.remove();
}

/* -------------------------------------------------------------------------- */
/* Field, trigger and content                                                 */
/* -------------------------------------------------------------------------- */

export interface EmojiPickerFieldProps extends Omit<ComponentProps<'input'>, 'children'> {
  /** An `EmojiPicker.Trigger`, at the field's end. Without one, for a sphere already on the page, emoji fly into the field. */
  children?: ReactNode;
}

/** A line to write in with the picker's button at its end. A chosen emoji flies into it. */
function EmojiPickerField({ className, children, ...props }: EmojiPickerFieldProps) {
  const slots = pickerVariants();
  const { target } = usePicker('EmojiPicker.Field');
  // With no trigger in it, a chosen emoji flies to the end of what is written.
  const landing = useRef<HTMLSpanElement>(null);
  const bare = children === undefined || children === null;
  useEffect(() => {
    if (!bare) return;
    target.current = landing.current;
    return () => {
      target.current = null;
    };
  }, [bare, target]);
  return (
    <div data-slot="emoji-picker-field" className={slots.field({ className })}>
      <input type="text" className={slots.fieldInput()} {...props} />
      {bare ? <span ref={landing} aria-hidden="true" className="pointer-events-none size-9 shrink-0" /> : null}
      {children}
    </div>
  );
}
EmojiPickerField.displayName = 'EmojiPicker.Field';

export interface EmojiPickerTriggerProps extends Popover.Trigger.Props {
  className?: string;
}

/** The button that opens it. A face when it has nothing in it. */
function EmojiPickerTrigger({ className, children, ...props }: EmojiPickerTriggerProps) {
  const { target } = usePicker('EmojiPicker.Trigger');
  return (
    <Popover.Trigger
      ref={target as { current: HTMLButtonElement | null }}
      data-slot="emoji-picker-trigger"
      aria-label={children ? undefined : 'Choose an emoji'}
      className={pickerVariants().trigger({ className })}
      {...props}
    >
      {children ?? (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 14.5c.8 1.2 2 1.9 3.5 1.9s2.7-.7 3.5-1.9M9 9.5v.5M15 9.5v.5" />
        </svg>
      )}
    </Popover.Trigger>
  );
}
EmojiPickerTrigger.displayName = 'EmojiPicker.Trigger';

export interface EmojiPickerContentProps extends Popover.Popup.Props {
  /** Which side of the trigger it opens on. Default `top`. */
  side?: Popover.Positioner.Props['side'];
  /** How it lines up with the trigger along that side. Default `end`. */
  align?: Popover.Positioner.Props['align'];
  /** The gap between the trigger and the picker, in pixels. Default `10`. */
  sideOffset?: number;
  /** Puts it over the trigger, middle on middle, as a `Dial` wants. Default `false`. */
  over?: boolean;
  /** Where in the document it is put. Default `document.body`. */
  container?: Popover.Portal.Props['container'];
  className?: string;
}

/** The layer the picker is in. It draws nothing of its own. */
function EmojiPickerContent({
  side = 'top',
  align = 'end',
  sideOffset = 10,
  over = false,
  container,
  className,
  ...props
}: EmojiPickerContentProps) {
  const slots = pickerVariants();
  return (
    <Popover.Portal container={container}>
      <Popover.Positioner
        side={over ? 'bottom' : side}
        align={over ? 'center' : align}
        sideOffset={over ? ({ anchor, positioner }) => -(anchor.height + positioner.height) / 2 : sideOffset}
        collisionPadding={8}
        collisionAvoidance={over ? { side: 'none', align: 'none' } : undefined}
        className={slots.positioner()}
      >
        <Popover.Popup data-slot="emoji-picker-content" className={slots.content({ className })} {...props} />
      </Popover.Positioner>
    </Popover.Portal>
  );
}
EmojiPickerContent.displayName = 'EmojiPicker.Content';

/* -------------------------------------------------------------------------- */
/* Skin tones                                                                 */
/* -------------------------------------------------------------------------- */

// What a tone looks like is a fact about the emoji and not about the theme.
const TONE_COLOURS = ['#ffc83d', '#f7dece', '#f3d2a2', '#d5ab88', '#af7e57', '#7c533e'];
const TONE_NAMES = ['No skin tone', 'Light', 'Medium-light', 'Medium', 'Medium-dark', 'Dark'];

function ToneButton({ tone, style, className }: { tone: number; style?: CSSProperties; className?: string }) {
  const picker = usePicker('EmojiPicker');
  const on = picker.tone === tone;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      aria-label={TONE_NAMES[tone]}
      tabIndex={on ? 0 : -1}
      className={pickerVariants().toneButton({ className })}
      style={{ '--tone': TONE_COLOURS[tone], ...style } as CSSProperties}
      onClick={() => picker.setTone(tone)}
      onKeyDown={(event) => {
        const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!by) return;
        event.preventDefault();
        const next = (tone + by + 6) % 6;
        picker.setTone(next);
        (event.currentTarget.parentElement?.querySelectorAll('button')[next] as HTMLElement | undefined)?.focus();
      }}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Sphere                                                                     */
/* -------------------------------------------------------------------------- */

const SLOTS = REACH * 2 + 1;
/** Room round the sphere for what sits on its curve. */
const ORBIT = 54;
const PILL = 34;
/** How far past the first column of a category it turns, so what faces the reader is that category. */
const FACE = 2;

export interface EmojiPickerSphereProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** How wide the sphere is, in pixels, without what is round it. Default `232`. */
  size?: number;
  /** What the search says while empty. Default "Search". */
  placeholder?: string;
  /** Whether the categories are round its trailing side. Default `true`. */
  showCategories?: boolean;
  /** Whether the skin tones are round its lower corner. Default `true`. */
  showTones?: boolean;
}

/**
 * Every emoji, on a sphere. Drag it, wheel it or use the arrow keys to turn
 * it. Typing searches: the rest dim and it turns to each match.
 */
function EmojiPickerSphere({
  size = 232,
  placeholder = 'Search',
  showCategories = true,
  showTones = true,
  className,
  style,
  ...props
}: EmojiPickerSphereProps) {
  const picker = usePicker('EmojiPicker.Sphere');
  const slots = pickerVariants();
  const id = useId();
  const { entries, starts, categories } = picker;
  const count = entries.length;
  const columns = columnsFor(count);
  const radius = size / 2;
  const box = size + ORBIT * 2;
  const centre = box / 2;
  const glyph = radius * STEP * 0.64;

  const ball = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLSpanElement | null)[]>([]);
  const chip = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const [active, setActive] = useState(0);
  const [category, setCategory] = useState(0);
  const [focused, setFocused] = useState(false);
  // Nothing is marked or named until something has been pointed at, typed or moved to.
  const [touched, setTouched] = useState(false);

  const matches = useMemo(() => search(entries, query), [entries, query]);
  const matched = useMemo(() => new Set(matches), [matches]);
  const searching = query.trim() !== '';

  // The emoji used lately take a column or two, so it opens on those and what comes after them.
  const opensOn = categories[0]?.value === 'recent' ? FACE - 1 : FACE;
  /** Everything the frames read and change. None of it is rendered. */
  const motion = useRef({
    turned: opensOn - 4,
    spin: 0,
    goal: opensOn as number | null,
    tip: 0,
    tipSpeed: 0,
    tipGoal: 0 as number | null,
    pointer: null as { x: number; y: number } | null,
    drag: null as {
      id: number;
      x: number;
      y: number;
      turned: number;
      tip: number;
      moved: boolean;
      last: number;
      speed: number;
    } | null,
    lens: 0,
    hover: -1,
    shown: -1,
    chipX: 0,
    chipY: 0,
  });
  const live = useRef({
    entries,
    count,
    columns,
    radius,
    tone: picker.tone,
    matched,
    searching,
    active,
    starts,
    category,
    touched,
  });
  live.current = {
    entries,
    count,
    columns,
    radius,
    tone: picker.tone,
    matched,
    searching,
    active,
    starts,
    category,
    touched,
  };

  const mark = useCallback((index: number) => {
    setActive(index);
    setTouched(true);
  }, []);

  const turnTo = useCallback((index: number) => {
    const { column, row } = cellOf(index);
    const state = motion.current;
    state.goal = nearestColumn(column, live.current.columns, state.turned);
    // Brought most of the way to the middle, so it is seen to have been found.
    state.tipGoal = Math.max(-1.05, Math.min(1.05, (row - (ROWS - 1) / 2) * STEP * 0.86));
  }, []);

  // A search turns to its first match, and clearing it goes back to the middle.
  useEffect(() => {
    setAt(0);
    if (!query.trim()) {
      motion.current.tipGoal = 0;
      return;
    }
    const first = search(live.current.entries, query)[0];
    if (first === undefined) return;
    mark(first);
    turnTo(first);
  }, [query, turnTo, mark]);

  // The frames.
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = motion.current;
    if (still) {
      state.turned = state.goal ?? state.turned;
    }
    let frame = 0;
    let last = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const seconds = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const { entries, count, columns, radius, tone, matched, searching, starts } = live.current;

      if (!state.drag) {
        if (state.goal !== null) {
          const next = still
            ? { value: state.goal, velocity: 0 }
            : follow(state.turned, state.spin, state.goal, 70, seconds);
          state.turned = next.value;
          state.spin = next.velocity;
          if (Math.abs(state.goal - state.turned) < 0.001 && Math.abs(state.spin) < 0.01) state.goal = null;
        } else {
          state.turned += state.spin * seconds;
          state.spin *= Math.exp(-2.4 * seconds);
        }
        if (state.tipGoal !== null) {
          const next = still
            ? { value: state.tipGoal, velocity: 0 }
            : follow(state.tip, state.tipSpeed, state.tipGoal, 70, seconds);
          state.tip = next.value;
          state.tipSpeed = next.velocity;
        }
      }
      state.lens += ((state.pointer && !state.drag ? 1 : 0) - state.lens) * Math.min(1, seconds * 12);

      const base = Math.round(state.turned);
      let nearest = -1;
      let nearestAt = 22;
      let chosen: { x: number; y: number; z: number } | null = null;
      let chosenCell: HTMLElement | null = null;
      const wanted = live.current.active;
      for (let offset = -REACH; offset <= REACH; offset += 1) {
        const column = base + offset;
        const slot = wrap(column, SLOTS);
        for (let row = 0; row < ROWS; row += 1) {
          const cell = cells.current[slot * ROWS + row];
          if (!cell) continue;
          const index = indexAt(column, row, count);
          const { x, y, z } = placeOf(column, row, state.turned, state.tip);
          if (index < 0 || z < 0.1) {
            if (cell.style.visibility !== 'hidden') cell.style.visibility = 'hidden';
            continue;
          }
          if (cell.style.visibility) cell.style.visibility = '';
          const key = `${index}:${tone}:${entries[index]!.emoji}`;
          if (cell.dataset.key !== key) {
            cell.dataset.key = key;
            cell.textContent = withTone(entries[index]!, tone);
            cell.setAttribute('aria-label', entries[index]!.name);
          }
          const px = x * radius;
          const py = y * radius;
          let scale = 1;
          if (state.pointer) {
            const away = Math.hypot(px - state.pointer.x, py - state.pointer.y);
            if (away < nearestAt && z > 0.35) {
              nearestAt = away;
              nearest = index;
            }
            scale += 0.34 * Math.exp(-((away / (radius * 0.26)) ** 2)) * state.lens;
          }
          const lon = (column - state.turned) * STEP;
          const lat = (row - (ROWS - 1) / 2) * STEP;
          // It lies on the surface: turned to its place, then out to the skin. There is no perspective,
          // so what is foreshortened is the tilt of each one, as on a globe seen from far off.
          cell.style.transform = `translate(-50%,-50%) rotateX(${state.tip}rad) rotateY(${lon}rad) rotateX(${-lat}rad) translateZ(${radius}px) scale(${scale})`;
          const edge = Math.min(1, (z - 0.1) / 0.4);
          const foot =
            searching && matched.has(index) ? 1 : 1 - 0.8 * Math.min(1, Math.max(0, (y - 0.42) / 0.55)) ** 1.4;
          cell.style.opacity = String(edge * foot * (searching && !matched.has(index) ? 0.1 : 1));
          cell.setAttribute('aria-selected', index === wanted ? 'true' : 'false');
          if (index === wanted && z > 0.3 && (!chosen || z > chosen.z)) {
            chosen = { x: px, y: py, z };
            chosenCell = cell;
          }
        }
      }

      if (!state.drag && nearest >= 0 && nearest !== state.hover) {
        state.hover = nearest;
        // While searching, only what matches can be pointed at.
        if (!searching || matched.has(nearest)) mark(nearest);
      }

      const halo = chip.current;
      if (halo) {
        const show = chosen && live.current.touched;
        if (show && chosen) {
          const fresh = state.shown < 0;
          const ease = fresh || still ? 1 : Math.min(1, seconds * 26);
          state.chipX += (chosen.x - state.chipX) * ease;
          state.chipY += (chosen.y - state.chipY) * ease;
          halo.style.transform = `translate(-50%,-50%) translate(${state.chipX}px,${state.chipY}px) scale(${0.72 + 0.4 * chosen.z})`;
          halo.style.opacity = String(Math.min(1, (chosen.z - 0.3) * 4));
          state.shown = live.current.active;
        } else {
          halo.style.opacity = '0';
          state.shown = -1;
        }
      }
      const owner = input.current;
      if (owner && chosenCell && owner.getAttribute('aria-activedescendant') !== chosenCell.id) {
        owner.setAttribute('aria-activedescendant', chosenCell.id);
      }

      // The category facing the reader.
      const facing = wrap(base, columns) * ROWS;
      let current = 0;
      for (let index = 0; index < starts.length; index += 1) if (starts[index]! <= facing + ROWS - 1) current = index;
      if (current !== live.current.category) setCategory(current);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  // A wheel turns it, and the page behind does not scroll.
  useEffect(() => {
    const node = ball.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const by = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const state = motion.current;
      state.goal = null;
      state.turned += by * 0.011;
      state.spin = Math.max(-14, Math.min(14, by * 0.12));
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, []);

  const fromMiddle = (event: { clientX: number; clientY: number }) => {
    const rect = ball.current!.getBoundingClientRect();
    return { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
  };

  const pick = (index: number) => {
    const entry = entries[index];
    if (!entry) return;
    const { chipX, chipY } = motion.current;
    const rect = ball.current?.getBoundingClientRect();
    const from = rect
      ? new DOMRect(rect.left + rect.width / 2 + chipX - 14, rect.top + rect.height / 2 + chipY - 14, 28, 28)
      : undefined;
    picker.choose(entry, from);
  };

  const step = (by: number) => {
    if (matches.length === 0) return;
    const next = (at + by + matches.length) % matches.length;
    setAt(next);
    mark(matches[next]!);
    turnTo(matches[next]!);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!searching || matches.length > 0) pick(active);
      return;
    }
    if (event.key === 'Escape' && query) {
      // The first Escape clears the search, and the next one closes the picker.
      event.preventDefault();
      event.stopPropagation();
      setQuery('');
      return;
    }
    if (searching) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        step(event.key === 'ArrowDown' ? 1 : -1);
      }
      return;
    }
    const { column, row } = cellOf(active);
    const to = {
      ArrowLeft: [column - 1, row],
      ArrowRight: [column + 1, row],
      ArrowUp: [column, row - 1],
      ArrowDown: [column, row + 1],
    }[event.key];
    if (!to) return;
    event.preventDefault();
    if (to[1]! < 0 || to[1]! >= ROWS) return;
    const next = indexAt(to[0]!, to[1]!, count);
    if (next < 0) return;
    motion.current.pointer = null;
    motion.current.hover = -1;
    mark(next);
    turnTo(next);
  };

  /* The search, bent round the sphere. */
  const pillRadius = radius + 28;
  const degrees = (pixels: number) => (pixels / pillRadius) * (180 / Math.PI);
  const typed = useRef<SVGTextElement>(null);
  const tail = useRef<SVGTextElement>(null);
  const [widths, setWidths] = useState({ text: 46, tail: 0, caret: 0 });
  const tally = searching ? (matches.length === 0 ? 'None' : `${at + 1} of ${matches.length}`) : '';
  const measure = useCallback(() => {
    const node = typed.current;
    const caret = input.current?.selectionStart ?? 0;
    const length = node?.getComputedTextLength() ?? 46;
    const chars = node?.getNumberOfChars() ?? 0;
    setWidths((was) => {
      const next = {
        text: length,
        tail: tail.current?.getComputedTextLength() ?? 0,
        caret: query && node && caret > 0 && chars > 0 ? node.getSubStringLength(0, Math.min(caret, chars)) : 0,
      };
      return was.text === next.text && was.tail === next.tail && was.caret === next.caret ? was : next;
    });
  }, [query]);
  useIsomorphicLayoutEffect(measure, [measure, tally]);

  const inset = 25;
  const length = inset + widths.text + (tally ? widths.tail + 8 : 0) + 6;
  const from = 225 - degrees(length) / 2;
  const to = 225 + degrees(length) / 2;
  const searchIcon = onCircle(centre, pillRadius, from + degrees(5));
  const caretAt = from + degrees(inset + widths.caret + 1);
  const caretIn = onCircle(centre, pillRadius - 9, caretAt);
  const caretOut = onCircle(centre, pillRadius + 9, caretAt);
  const pillMiddle = onCircle(centre, pillRadius, 225);
  const current = entries[active];

  return (
    <div
      data-slot="emoji-picker-sphere"
      className={slots.sphere({ className })}
      style={{ width: box, height: box, ...style }}
      {...props}
    >
      <div
        ref={ball}
        id={`${id}-list`}
        role="listbox"
        aria-label="Emoji"
        className={slots.ball()}
        style={{ left: ORBIT, top: ORBIT, width: size, height: size }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          const state = motion.current;
          state.pointer = fromMiddle(event);
          state.drag = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            turned: state.turned,
            tip: state.tip,
            moved: false,
            last: event.timeStamp,
            speed: 0,
          };
        }}
        onPointerMove={(event) => {
          const state = motion.current;
          state.pointer = fromMiddle(event);
          const drag = state.drag;
          if (!drag) return;
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;
          if (!drag.moved && Math.hypot(dx, dy) < 4) return;
          drag.moved = true;
          state.goal = null;
          state.tipGoal = null;
          const before = state.turned;
          state.turned = drag.turned - dx / (radius * STEP);
          state.tip = Math.max(-0.75, Math.min(0.75, drag.tip - dy / radius));
          const seconds = Math.max(0.004, (event.timeStamp - drag.last) / 1000);
          drag.last = event.timeStamp;
          drag.speed = drag.speed * 0.6 + ((state.turned - before) / seconds) * 0.4;
        }}
        onPointerUp={(event) => {
          const state = motion.current;
          const drag = state.drag;
          state.drag = null;
          if (!drag) return;
          if (drag.moved) {
            // A hand that has stopped before letting go throws nothing.
            const idle = event.timeStamp - drag.last > 80;
            state.spin = idle ? 0 : Math.max(-16, Math.min(16, drag.speed));
            state.tipSpeed = 0;
          } else {
            // The cell under the press, which on touch was not hovered first.
            const p = fromMiddle(event);
            let best = -1;
            let bestAt = 24;
            const base = Math.round(state.turned);
            for (let offset = -REACH; offset <= REACH; offset += 1) {
              for (let row = 0; row < ROWS; row += 1) {
                const place = placeOf(base + offset, row, state.turned, state.tip);
                const index = indexAt(base + offset, row, count);
                if (index < 0 || place.z < 0.3 || (searching && !matched.has(index))) continue;
                const away = Math.hypot(place.x * radius - p.x, place.y * radius - p.y);
                if (away < bestAt) {
                  bestAt = away;
                  best = index;
                }
              }
            }
            if (best >= 0) {
              state.chipX = p.x;
              state.chipY = p.y;
              mark(best);
              pick(best);
            }
          }
          if (event.pointerType !== 'mouse') state.pointer = null;
          input.current?.focus({ preventScroll: true });
        }}
        onPointerCancel={() => {
          motion.current.drag = null;
        }}
        onPointerLeave={() => {
          motion.current.pointer = null;
          motion.current.hover = -1;
        }}
      >
        <span
          ref={chip}
          aria-hidden="true"
          data-ring={searching ? '' : undefined}
          className={slots.chip()}
          style={{ width: glyph * 1.65, height: glyph * 1.65 }}
        />
        {Array.from({ length: SLOTS * ROWS }, (_, index) => (
          <span
            key={index}
            id={`${id}-${index}`}
            role="option"
            aria-selected="false"
            ref={(node) => {
              cells.current[index] = node;
            }}
            className={slots.cell()}
            style={{ fontSize: glyph, visibility: 'hidden' }}
          />
        ))}
      </div>

      <svg
        aria-hidden="true"
        width={box}
        height={box}
        viewBox={`0 0 ${box} ${box}`}
        className="pointer-events-none absolute inset-0"
      >
        <defs>
          <path id={`${id}-search`} d={arcPath(centre, pillRadius, from, Math.min(from + 175, 360))} />
          <path id={`${id}-name`} d={arcPath(centre, radius + 26, 150, 30, true)} />
        </defs>
        <path
          d={arcPath(centre, pillRadius, from, to)}
          fill="none"
          strokeWidth={PILL + 3}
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
          transform={`translate(${searchIcon.x} ${searchIcon.y}) rotate(${from + 90 + degrees(5)})`}
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          className="stroke-muted-foreground"
        >
          <circle cx="-1" cy="-1" r="5" />
          <path d="m2.7 2.7 3.6 3.6" />
        </g>
        <text ref={typed} dominantBaseline="central" className={query ? slots.arcText() : slots.arcHint()}>
          <textPath href={`#${id}-search`} startOffset={inset}>
            {query || placeholder}
          </textPath>
        </text>
        {tally ? (
          <text ref={tail} dominantBaseline="central" className={slots.arcHint()}>
            <textPath href={`#${id}-search`} startOffset={inset + widths.text + 8}>
              {tally}
            </textPath>
          </text>
        ) : null}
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
            {current && touched && !(searching && matches.length === 0) ? shorten(current.name) : ''}
          </textPath>
        </text>
      </svg>

      <input
        ref={input}
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-label={placeholder}
        autoComplete="off"
        spellCheck={false}
        value={query}
        maxLength={16}
        onChange={(event) => setQuery(event.target.value)}
        onSelect={measure}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={onKeyDown}
        className={slots.arcInput()}
        style={{
          left: pillMiddle.x,
          top: pillMiddle.y,
          width: length + PILL,
          height: PILL + 8,
          transform: 'translate(-50%,-50%) rotate(-45deg)',
        }}
      />
      <span role="status" className="sr-only">
        {searching && matches.length === 0 ? 'No emoji match' : current?.name}
      </span>

      {showCategories ? (
        <div role="toolbar" aria-label="Categories" aria-orientation="vertical">
          {categories.map((each, index) => {
            const spread = Math.min(112, categories.length * 13);
            const angle = categories.length > 1 ? -spread / 2 + (spread / (categories.length - 1)) * index : 0;
            const p = onCircle(centre, radius + 32, angle);
            return (
              <button
                key={each.value}
                type="button"
                aria-pressed={index === category}
                aria-label={each.label}
                title={each.label}
                className={slots.dialButton()}
                style={{ left: p.x, top: p.y }}
                onClick={() => {
                  setQuery('');
                  setActive(starts[index]!);
                  setTouched(false);
                  motion.current.goal = nearestColumn(
                    cellOf(starts[index]!).column + FACE,
                    columns,
                    motion.current.turned
                  );
                  motion.current.tipGoal = 0;
                }}
              >
                {each.icon}
              </button>
            );
          })}
        </div>
      ) : null}

      {showTones ? (
        <div role="radiogroup" aria-label="Skin tone">
          {TONE_COLOURS.map((_, tone) => {
            const p = onCircle(centre, radius + 26, 178 - tone * 8.5);
            return <ToneButton key={tone} tone={tone} style={{ left: p.x, top: p.y }} />;
          })}
        </div>
      ) : null}
    </div>
  );
}
EmojiPickerSphere.displayName = 'EmojiPicker.Sphere';

/** As much of a name as the curve under the sphere has room for. */
const shorten = (name: string) => (name.length > 24 ? `${name.slice(0, 23).trimEnd()}…` : name);

/* -------------------------------------------------------------------------- */
/* Fan                                                                        */
/* -------------------------------------------------------------------------- */

/** Rings of emoji, from the rim in, as shares of the rim's radius. */
const RINGS = [1, 0.785, 0.58];
const FAN_STEP = (13.5 * Math.PI) / 180;
/** Columns drawn each side of the one at the top. */
const FAN_REACH = 7;
const FAN_SLOTS = FAN_REACH * 2 + 1;

export interface EmojiPickerFanProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** How wide it is, in pixels. It is a little over half as tall. Default `344`. */
  size?: number;
  /** What the search says while empty. Default "Search". */
  placeholder?: string;
}

/**
 * Half a wheel of emoji, in three rings, rising out of a search bar. Drag it
 * round like a dial. Typing leaves only what matches on it.
 */
function EmojiPickerFan({ size = 344, placeholder = 'Search', className, ...props }: EmojiPickerFanProps) {
  const picker = usePicker('EmojiPicker.Fan');
  const slots = pickerVariants();
  const id = useId();
  const { entries, starts, categories, tone } = picker;
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const [category, setCategory] = useState(0);
  const searching = query.trim() !== '';
  const list = useMemo(
    () => (searching ? search(entries, query) : entries.map((_, index) => index)),
    [searching, query, entries]
  );
  const count = list.length;
  const columns = Math.max(1, Math.ceil(count / RINGS.length));
  // A few matches stand once, in the middle. Only a list too long to see whole comes round again.
  const wraps = columns > FAN_SLOTS;

  const rim = size / 2 - 26;
  const centre = size / 2;
  const hub = rim * 0.27;
  const height = centre;

  const arch = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLSpanElement | null)[]>([]);
  const chip = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const motion = useRef({
    turned: 4,
    spin: 0,
    goal: (FAN_REACH - 1) as number | null,
    pointer: null as { x: number; y: number } | null,
    drag: null as { angle: number; turned: number; moved: boolean; last: number; speed: number } | null,
    hover: -1,
  });

  /** The place in `list` at a column and ring, or -1. */
  const placeAt = useCallback(
    (column: number, ring: number) => {
      const at = wraps ? wrap(column, columns) : column;
      if (at < 0 || at >= columns) return -1;
      const index = at * RINGS.length + ring;
      return index < count ? index : -1;
    },
    [wraps, columns, count]
  );
  const live = useRef({ list, entries, tone, active, placeAt, starts, category, searching, rim, centre });
  live.current = { list, entries, tone, active, placeAt, starts, category, searching, rim, centre };

  // A search stands its matches in the middle, and clearing it goes back to the start.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const state = motion.current;
    if (searching) {
      state.goal = wraps ? FAN_REACH - 1 : (columns - 1) / 2;
      state.turned = state.goal - 1.5;
      setActive(list[0] ?? -1);
    } else {
      state.goal = FAN_REACH - 1;
      state.turned = state.goal - 1.5;
      setActive(-1);
    }
  }, [list, searching, wraps, columns]);

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = motion.current;
    let frame = 0;
    let last = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const seconds = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const { list, entries, tone, active, placeAt, starts, searching, rim, centre } = live.current;
      if (!state.drag) {
        if (state.goal !== null) {
          const next = still
            ? { value: state.goal, velocity: 0 }
            : follow(state.turned, state.spin, state.goal, 80, seconds);
          state.turned = next.value;
          state.spin = next.velocity;
          if (Math.abs(state.goal - state.turned) < 0.001 && Math.abs(state.spin) < 0.01) state.goal = null;
        } else {
          state.turned += state.spin * seconds;
          state.spin *= Math.exp(-2.6 * seconds);
        }
      }
      const base = Math.round(state.turned);
      let nearest = -1;
      let nearestAt = 22;
      let marked: { x: number; y: number; size: number; show: number } | null = null;
      for (let offset = -FAN_REACH; offset <= FAN_REACH; offset += 1) {
        const column = base + offset;
        const slot = wrap(column, FAN_SLOTS);
        const angle = (column - state.turned) * FAN_STEP;
        // Out of sight at the ends, where it goes into the bar.
        const show = Math.min(1, Math.max(0, (1.56 - Math.abs(angle)) / 0.3));
        for (let ring = 0; ring < RINGS.length; ring += 1) {
          const cell = cells.current[slot * RINGS.length + ring];
          if (!cell) continue;
          const place = placeAt(column, ring);
          if (place < 0 || show <= 0) {
            if (cell.style.visibility !== 'hidden') cell.style.visibility = 'hidden';
            continue;
          }
          if (cell.style.visibility) cell.style.visibility = '';
          const index = list[place]!;
          const entry = entries[index]!;
          const key = `${index}:${tone}:${entry.emoji}`;
          if (cell.dataset.key !== key) {
            cell.dataset.key = key;
            cell.textContent = withTone(entry, tone);
            cell.setAttribute('aria-label', entry.name);
          }
          const radius = rim * RINGS[ring]!;
          const x = centre + Math.sin(angle) * radius;
          const y = centre - Math.cos(angle) * radius;
          const glyph = radius * FAN_STEP * 0.66;
          let scale = 1;
          if (state.pointer && !state.drag) {
            const away = Math.hypot(x - state.pointer.x, y - state.pointer.y);
            if (away < nearestAt && show > 0.4) {
              nearestAt = away;
              nearest = index;
            }
            scale += 0.3 * Math.exp(-((away / 26) ** 2));
          }
          cell.style.fontSize = `${glyph}px`;
          cell.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${angle}rad) scale(${scale})`;
          cell.style.opacity = String(show);
          cell.setAttribute('aria-selected', index === active ? 'true' : 'false');
          if (index === active) marked = { x, y, size: glyph * 1.62, show };
          if (index === active && input.current?.getAttribute('aria-activedescendant') !== cell.id) {
            input.current?.setAttribute('aria-activedescendant', cell.id);
          }
        }
      }
      if (!state.drag && nearest >= 0 && nearest !== state.hover) {
        state.hover = nearest;
        setActive(nearest);
      }
      const halo = chip.current;
      if (halo) {
        halo.style.opacity = marked ? String(marked.show) : '0';
        if (marked) {
          halo.style.width = halo.style.height = `${marked.size}px`;
          halo.style.transform = `translate(${marked.x}px,${marked.y}px) translate(-50%,-50%)`;
        }
      }
      if (!searching) {
        const top = placeAt(base - Math.round(FAN_REACH * 0.6), 0);
        let current = 0;
        for (let index = 0; index < starts.length; index += 1)
          if (starts[index]! <= top + RINGS.length - 1) current = index;
        if (top >= 0 && current !== live.current.category) setCategory(current);
      }
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const node = arch.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const by = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      motion.current.goal = null;
      motion.current.turned += by * 0.014;
      motion.current.spin = Math.max(-16, Math.min(16, by * 0.14));
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, []);

  const within = (event: { clientX: number; clientY: number }) => {
    const rect = arch.current!.getBoundingClientRect();
    // Measured as laid out, so it holds while the picker is still growing in.
    const scale = rect.width / size || 1;
    return { x: (event.clientX - rect.left) / scale, y: (event.clientY - rect.top) / scale };
  };
  const angleOf = (point: { x: number; y: number }) => Math.atan2(point.x - centre, centre - point.y);

  const pick = (index: number) => {
    const entry = entries[index];
    if (!entry) return;
    const cell = cells.current.find(
      (each) => each?.dataset.key?.startsWith(`${index}:`) && each.style.visibility === ''
    );
    picker.choose(entry, cell?.getBoundingClientRect());
  };

  const moveTo = (place: number) => {
    const index = list[place];
    if (index === undefined) return;
    motion.current.pointer = null;
    setActive(index);
    const column = Math.floor(place / RINGS.length);
    const state = motion.current;
    const near = wraps ? nearestColumn(column, columns, state.turned) : column;
    // Turned only when it would otherwise be out near an end.
    if (wraps && Math.abs(near - state.turned) > 4) state.goal = near;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (active >= 0) pick(active);
      return;
    }
    if (event.key === 'Escape' && query) {
      event.preventDefault();
      event.stopPropagation();
      setQuery('');
      return;
    }
    const by = {
      ArrowRight: RINGS.length,
      ArrowLeft: -RINGS.length,
      ArrowUp: -1,
      ArrowDown: 1,
    }[event.key];
    if (!by || (query && Math.abs(by) > 1 && event.currentTarget.selectionStart !== query.length)) return;
    event.preventDefault();
    const at = list.indexOf(active);
    const from = at < 0 ? (wraps ? wrap(Math.round(motion.current.turned), columns) : 0) * RINGS.length : at;
    const next = at < 0 ? from : wraps ? wrap(from + by, count) : Math.min(count - 1, Math.max(0, from + by));
    moveTo(next);
  };

  const current = active >= 0 ? entries[active] : undefined;
  return (
    <div data-slot="emoji-picker-fan" className={slots.fan({ className })} {...props}>
      <div
        ref={arch}
        id={`${id}-list`}
        role="listbox"
        aria-label="Emoji"
        className={slots.fanArch()}
        style={{ width: size, height }}
        onPointerDown={(event) => {
          if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          const point = within(event);
          motion.current.pointer = point;
          motion.current.drag = {
            angle: angleOf(point),
            turned: motion.current.turned,
            moved: false,
            last: event.timeStamp,
            speed: 0,
          };
        }}
        onPointerMove={(event) => {
          const state = motion.current;
          const point = within(event);
          state.pointer = point;
          const drag = state.drag;
          if (!drag) return;
          const by = angleOf(point) - drag.angle;
          if (!drag.moved && Math.abs(by) < 0.03) return;
          drag.moved = true;
          state.goal = null;
          const before = state.turned;
          state.turned = drag.turned - by / FAN_STEP;
          const seconds = Math.max(0.004, (event.timeStamp - drag.last) / 1000);
          drag.last = event.timeStamp;
          drag.speed = drag.speed * 0.6 + ((state.turned - before) / seconds) * 0.4;
        }}
        onPointerUp={(event) => {
          const state = motion.current;
          const drag = state.drag;
          state.drag = null;
          if (!drag) return;
          if (drag.moved) {
            state.spin = event.timeStamp - drag.last > 80 ? 0 : Math.max(-18, Math.min(18, drag.speed));
            // A short list has ends, and comes back to the middle.
            if (!wraps) state.goal = (columns - 1) / 2;
          } else {
            const point = within(event);
            let best = -1;
            let bestAt = 24;
            const base = Math.round(state.turned);
            for (let offset = -FAN_REACH; offset <= FAN_REACH; offset += 1) {
              for (let ring = 0; ring < RINGS.length; ring += 1) {
                const place = placeAt(base + offset, ring);
                if (place < 0) continue;
                const angle = (base + offset - state.turned) * FAN_STEP;
                const radius = rim * RINGS[ring]!;
                const away = Math.hypot(
                  centre + Math.sin(angle) * radius - point.x,
                  centre - Math.cos(angle) * radius - point.y
                );
                if (away < bestAt) {
                  bestAt = away;
                  best = list[place]!;
                }
              }
            }
            if (best >= 0) {
              setActive(best);
              pick(best);
            }
          }
          if (event.pointerType !== 'mouse') state.pointer = null;
          input.current?.focus({ preventScroll: true });
        }}
        onPointerCancel={() => {
          motion.current.drag = null;
        }}
        onPointerLeave={() => {
          motion.current.pointer = null;
          motion.current.hover = -1;
        }}
      >
        <span aria-hidden="true" className={slots.fanSkin()} />
        <span
          aria-hidden="true"
          className={slots.fanHub()}
          style={{ left: centre - hub, top: centre - hub, width: hub * 2, height: hub * 2 }}
        />
        <span
          aria-hidden="true"
          className={slots.fanHubGlyph()}
          style={{ left: centre, bottom: hub * 0.18, fontSize: hub * 0.62 }}
        >
          {current ? withTone(current, tone) : ''}
        </span>
        <span ref={chip} aria-hidden="true" className={slots.fanChip()} />
        {Array.from({ length: FAN_SLOTS * RINGS.length }, (_, index) => (
          <span
            key={index}
            id={`${id}-${index}`}
            role="option"
            aria-selected="false"
            ref={(node) => {
              cells.current[index] = node;
            }}
            className={slots.fanCell()}
            style={{ visibility: 'hidden' }}
          />
        ))}
        {categories.map((each, index) => {
          const spread = 148;
          const angle = categories.length > 1 ? -spread / 2 + (spread / (categories.length - 1)) * index : 0;
          const p = onCircle(centre, rim * 0.4, angle - 90);
          return (
            <button
              key={each.value}
              type="button"
              aria-pressed={!searching && index === category}
              aria-label={each.label}
              title={each.label}
              className={slots.fanTab()}
              style={{ left: p.x, top: p.y }}
              onClick={() => {
                setQuery('');
                const column = Math.floor(starts[index]! / RINGS.length) + Math.round(FAN_REACH * 0.6);
                // After the search has been cleared and the whole list is back on the wheel.
                requestAnimationFrame(() => {
                  const state = motion.current;
                  state.goal = nearestColumn(column, Math.ceil(entries.length / RINGS.length), state.turned);
                });
              }}
            >
              {each.icon}
            </button>
          );
        })}
      </div>
      <div className={slots.fanBar()} style={{ width: size }}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-label={placeholder}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          className={slots.panelInput()}
        />
        <span role="status" className={slots.fanNote()}>
          {searching && count === 0 ? 'None match' : (current?.name ?? '')}
        </span>
        <button
          type="button"
          aria-label={`Skin tone: ${TONE_NAMES[tone]}`}
          title={TONE_NAMES[tone]}
          className={slots.fanTone()}
          onClick={() => picker.setTone((tone + 1) % 6)}
        >
          {withTone({ emoji: '✋', name: '', tones: true }, tone)}
        </button>
      </div>
    </div>
  );
}
EmojiPickerFan.displayName = 'EmojiPicker.Fan';

/* -------------------------------------------------------------------------- */
/* Panel                                                                      */
/* -------------------------------------------------------------------------- */

const ACROSS = 8;

export interface EmojiPickerPanelProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What the search says while empty. Default "Search emoji…". */
  placeholder?: string;
  /** What the list says when nothing matches. Default "No emoji match". */
  emptyText?: ReactNode;
}

/** A grid under category headings, with a search, a row of categories and the name of the one pointed at. */
function EmojiPickerPanel({
  placeholder = 'Search emoji…',
  emptyText = 'No emoji match',
  className,
  ...props
}: EmojiPickerPanelProps) {
  const picker = usePicker('EmojiPicker.Panel');
  const slots = pickerVariants();
  const { entries, starts, categories, tone } = picker;
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [category, setCategory] = useState(0);
  const matches = useMemo(() => search(entries, query), [entries, query]);
  const searching = query.trim() !== '';
  const sections = useMemo(
    () =>
      searching
        ? [{ value: 'found', label: matches.length === 1 ? '1 found' : `${matches.length} found`, indexes: matches }]
        : categories.map((each, index) => ({
            value: each.value,
            label: each.label,
            indexes: each.emojis.map((_, place) => starts[index]! + place),
          })),
    [searching, matches, categories, starts]
  );
  useEffect(() => {
    setActive(searching ? (matches[0] ?? -1) : 0);
    list.current?.scrollTo({ top: 0 });
  }, [searching, matches]);

  const cellAt = (index: number) => list.current?.querySelector<HTMLElement>(`[data-index="${index}"]`);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && entries[active]) {
      event.preventDefault();
      picker.choose(entries[active]!, cellAt(active)?.getBoundingClientRect());
      return;
    }
    const by = { ArrowDown: ACROSS, ArrowUp: -ACROSS, ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by || (query && Math.abs(by) === 1 && event.currentTarget.selectionStart !== query.length)) return;
    event.preventDefault();
    const order = sections.flatMap((section) => section.indexes);
    const from = order.indexOf(active);
    const next = order[Math.min(order.length - 1, Math.max(0, from + by))];
    if (next === undefined) return;
    setActive(next);
    requestAnimationFrame(() => cellAt(next)?.scrollIntoView({ block: 'nearest' }));
  };

  const current = entries[active];
  return (
    <div data-slot="emoji-picker-panel" className={slots.panel({ className })} {...props}>
      <div className={slots.panelSearch()}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={current ? `${id}-${active}` : undefined}
          aria-label={placeholder}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          className={slots.panelInput()}
        />
      </div>
      <div
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-label="Emoji"
        className={slots.panelList()}
        onScroll={(event) => {
          if (searching) return;
          const box = event.currentTarget.getBoundingClientRect().top + 8;
          let shown = 0;
          event.currentTarget.querySelectorAll('section').forEach((section, index) => {
            if (section.getBoundingClientRect().top <= box + 24) shown = index;
          });
          setCategory(shown);
        }}
        onPointerOver={(event) => {
          const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-index]');
          if (cell) setActive(Number(cell.dataset.index));
        }}
        onClick={(event) => {
          const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-index]');
          const entry = cell ? entries[Number(cell.dataset.index)] : undefined;
          if (entry) picker.choose(entry, cell!.getBoundingClientRect());
        }}
      >
        {searching && matches.length === 0 ? <div className={slots.panelEmpty()}>{emptyText}</div> : null}
        {sections.map((section) => (
          <section key={section.value} aria-label={section.label} className={slots.panelSection()}>
            <div className={slots.panelHeading()}>{section.label}</div>
            <div role="group" aria-label={section.label} className={slots.panelGrid()}>
              {section.indexes.map((index) => (
                <span
                  key={index}
                  id={`${id}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  aria-label={entries[index]!.name}
                  data-index={index}
                  data-active={index === active ? '' : undefined}
                  className={slots.panelCell()}
                >
                  {withTone(entries[index]!, tone)}
                </span>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div role="toolbar" aria-label="Categories" className={slots.panelTabs()}>
        {categories.map((each, index) => (
          <button
            key={each.value}
            type="button"
            aria-label={each.label}
            title={each.label}
            aria-pressed={!searching && index === category}
            className={slots.panelTab()}
            onClick={() => {
              setQuery('');
              requestAnimationFrame(() => {
                const section = list.current?.querySelectorAll('section')[index];
                section?.scrollIntoView({ block: 'start' });
                setCategory(index);
              });
            }}
          >
            {each.icon}
          </button>
        ))}
      </div>
      <div className={slots.preview()}>
        <span aria-hidden="true" className={slots.previewGlyph()}>
          {current ? withTone(current, tone) : ''}
        </span>
        <span className={slots.previewName()}>{current?.name}</span>
        <div role="radiogroup" aria-label="Skin tone" className={slots.tones()}>
          {TONE_COLOURS.map((_, each) => (
            <ToneButton key={each} tone={each} className="relative translate-x-0 translate-y-0" />
          ))}
        </div>
      </div>
    </div>
  );
}
EmojiPickerPanel.displayName = 'EmojiPicker.Panel';

/* -------------------------------------------------------------------------- */
/* Reactions                                                                  */
/* -------------------------------------------------------------------------- */

/** The entry for an emoji, or one made from it when the picker's own list does not have it. */
const entryFor = (entries: readonly EmojiEntry[], emoji: string): EmojiEntry =>
  entries.find((entry) => entry.emoji === emoji) ?? { emoji, name: emoji };

export interface EmojiPickerReactionsProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The usual few. Default `👍 ❤️ 😂 🎉 😮`. */
  emojis?: readonly string[];
  /** Which are on, drawn as pressed. */
  value?: readonly string[];
  /** An `EmojiPicker.Trigger` for the rest, after a rule. */
  children?: ReactNode;
}

const USUAL = ['👍', '❤️', '😂', '🎉', '😮'];

/** A row of the usual few, each growing as the pointer nears it, with a way to the rest at its end. */
function EmojiPickerReactions({
  emojis = USUAL,
  value = [],
  className,
  children,
  ...props
}: EmojiPickerReactionsProps) {
  const picker = usePicker('EmojiPicker.Reactions');
  const slots = pickerVariants();
  const [over, setOver] = useState<number | null>(null);
  return (
    <div
      role="toolbar"
      aria-label="Reactions"
      data-slot="emoji-picker-reactions"
      className={slots.reactions({ className })}
      onPointerLeave={() => setOver(null)}
      {...props}
    >
      {emojis.map((emoji, index) => {
        const entry = entryFor(picker.entries, emoji);
        const away = over === null ? 9 : Math.abs(over - index);
        const grow = away === 0 ? 1.45 : away === 1 ? 1.14 : 1;
        return (
          <button
            key={emoji}
            type="button"
            aria-label={entry.name}
            aria-pressed={value.includes(emoji)}
            className={slots.reaction()}
            style={{ scale: String(grow), translate: `0 ${away === 0 ? -4 : 0}px`, zIndex: away === 0 ? 1 : 0 }}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setOver(index)}
            onFocus={(event) => event.currentTarget.matches(':focus-visible') && setOver(index)}
            onBlur={() => setOver(null)}
            onClick={() => picker.choose(entry)}
          >
            {withTone(entry, picker.tone)}
          </button>
        );
      })}
      {children ? (
        <>
          <span aria-hidden="true" className={slots.reactionSeparator()} />
          {children}
        </>
      ) : null}
    </div>
  );
}
EmojiPickerReactions.displayName = 'EmojiPicker.Reactions';

/* -------------------------------------------------------------------------- */
/* Dial                                                                       */
/* -------------------------------------------------------------------------- */

export interface EmojiPickerDialProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The emoji in the ring, from the top round clockwise. Six to ten read best. */
  emojis: readonly string[];
  /** The ring's width, in pixels. Default `216`. */
  size?: number;
  /** What its middle says before one is pointed at. Default "Pick one". */
  hint?: ReactNode;
}

/**
 * A few emoji in a ring. Which one is chosen by the pointer's direction from
 * the middle, so nothing has to be aimed at. Put it in a `Content` with `over`.
 */
function EmojiPickerDial({ emojis, size = 216, hint = 'Pick one', className, style, ...props }: EmojiPickerDialProps) {
  const picker = usePicker('EmojiPicker.Dial');
  const slots = pickerVariants();
  const [active, setActive] = useState<number | null>(null);
  const self = useRef<HTMLDivElement>(null);
  const centre = size / 2;
  const reach = size / 2 - 32;
  const each = 360 / Math.max(1, emojis.length);
  const entries = emojis.map((emoji) => entryFor(picker.entries, emoji));
  const id = useId();

  useEffect(() => {
    self.current?.focus({ preventScroll: true });
  }, []);

  const pick = (index: number) => {
    const entry = entries[index];
    const node = self.current?.querySelectorAll<HTMLElement>('[role=option]')[index];
    if (entry) picker.choose(entry, node?.getBoundingClientRect());
  };
  const direction = (event: { clientX: number; clientY: number }) => {
    const rect = self.current!.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    if (Math.hypot(x, y) < 34) return null;
    const angle = (Math.atan2(y, x) * 180) / Math.PI + 90;
    return Math.round((((angle % 360) + 360) % 360) / each) % emojis.length;
  };
  const middle = active === null ? 0 : active * each - 90;

  return (
    <div
      ref={self}
      role="listbox"
      tabIndex={0}
      aria-label="Emoji"
      aria-activedescendant={active === null ? undefined : `${id}-${active}`}
      data-slot="emoji-picker-dial"
      className={slots.dial({ className })}
      style={{ width: size, height: size, ...style }}
      onPointerMove={(event) => setActive(direction(event))}
      onPointerLeave={() => setActive(null)}
      onPointerUp={(event) => {
        const index = direction(event);
        if (index !== null) pick(index);
      }}
      onKeyDown={(event) => {
        const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (by) {
          event.preventDefault();
          setActive(((active ?? (by > 0 ? -1 : 0)) + by + emojis.length) % emojis.length);
        } else if ((event.key === 'Enter' || event.key === ' ') && active !== null) {
          event.preventDefault();
          pick(active);
        }
      }}
      {...props}
    >
      <span aria-hidden="true" className={slots.dialDisc()} />
      {active === null ? null : (
        <svg aria-hidden="true" viewBox={`0 0 ${size} ${size}`} className={slots.dialWedge()}>
          <path
            d={`${arcPath(centre, reach, middle - each / 2 + 4, middle + each / 2 - 4)}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="46"
            strokeLinecap="round"
          />
        </svg>
      )}
      {entries.map((entry, index) => {
        const p = onCircle(0, reach, index * each - 90);
        return (
          <span
            key={entry.emoji}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === active}
            aria-label={entry.name}
            data-active={index === active ? '' : undefined}
            className={slots.dialItem()}
            // Out from the middle by its margin, which leaves its transform for its size.
            style={{ marginLeft: p.x, marginTop: p.y, transitionDelay: active === null ? `${index * 16}ms` : '0ms' }}
          >
            {withTone(entry, picker.tone)}
          </span>
        );
      })}
      <span aria-hidden="true" className={slots.dialMiddle()}>
        {active === null ? hint : entries[active]!.name}
      </span>
    </div>
  );
}
EmojiPickerDial.displayName = 'EmojiPicker.Dial';

export const EmojiPicker = Object.assign(EmojiPickerRoot, {
  Field: EmojiPickerField,
  Trigger: EmojiPickerTrigger,
  Content: EmojiPickerContent,
  Sphere: EmojiPickerSphere,
  Fan: EmojiPickerFan,
  Panel: EmojiPickerPanel,
  Reactions: EmojiPickerReactions,
  Dial: EmojiPickerDial,
});

export {
  EmojiPickerField,
  EmojiPickerTrigger,
  EmojiPickerContent,
  EmojiPickerSphere,
  EmojiPickerFan,
  EmojiPickerPanel,
  EmojiPickerReactions,
  EmojiPickerDial,
};
