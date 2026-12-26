'use client';

/**
 * DatePicker — chooses a day, or a span of days, from a month that turns on a
 * ball.
 *
 * ```tsx
 * <DatePicker value={date} onValueChange={setDate}>
 *   <DatePicker.Field placeholder="Pick a date">
 *     <DatePicker.Trigger />
 *   </DatePicker.Field>
 *   <DatePicker.Content>
 *     <DatePicker.Sphere />
 *   </DatePicker.Content>
 * </DatePicker>
 * ```
 *
 * ## The month is a drum
 *
 * The weeks sit on a drum that curves only up and down, so the days of the
 * week stay in their columns under a header that does not move. The chosen
 * week is full size across the middle and the ones above and below it shrink
 * and fade as they curve away. A wheel, a drag or the arrow keys turn it a
 * week at a time, and it runs on into the next month without a page to turn.
 *
 * ## Everything round it is on its curve
 *
 * The search is a pill bent round the top, which reads "18 dec", "next fri"
 * or "tomorrow". The months are on an orbit down the right and the years on
 * the lower left, each a press away, and the day or stay is named beneath.
 *
 * ## Four ways to pick
 *
 * `Sphere` for the whole of it. `Fan` for two weeks on half a wheel, rising
 * out of a field. `Panel` for a month grid in a form. `Strip` for a week in a
 * row, whose calendar button opens the rest.
 */
import { Popover } from '@base-ui/react/popover';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { tv } from 'tailwind-variants';
import {
  addDays,
  addMonths,
  day,
  drumPosition,
  follow,
  formatDate,
  formatRange,
  parseDate,
  sameDay,
  startOfWeek,
  weekdayHeads,
  weeksOfMonth,
} from './calendar';

export type DateRange = { from: Date; to?: Date };
export type DateValue = Date | DateRange | null;

/**
 * Listens to the wheel directly rather than through React, whose wheel
 * listener is passive, so turning the drum does not also scroll the page.
 */
function useWheel(onWheel: (event: globalThis.WheelEvent) => void) {
  const latest = useRef(onWheel);
  latest.current = onWheel;
  const listen = useRef((event: globalThis.WheelEvent) => latest.current(event));
  const attached = useRef<Element | null>(null);
  return useCallback((node: Element | null) => {
    attached.current?.removeEventListener('wheel', listen.current as EventListener);
    attached.current = node;
    node?.addEventListener('wheel', listen.current as EventListener, { passive: false });
  }, []);
}

const pickerVariants = tv({
  slots: {
    field: [
      'flex h-12 w-full min-w-0 items-center gap-2 rounded-full border bg-popover ps-4 pe-1.5 text-sm text-popover-foreground shadow-[0_10px_24px_-12px_rgb(0_0_0/0.18)] [&>svg]:shrink-0 [&>svg]:text-muted-foreground',
      // In a field the trigger is a pressed circle with a chevron, as in the other pickers' fields.
      '[&_[data-slot=date-picker-trigger]]:bg-muted [&_[data-slot=date-picker-trigger]]:text-foreground [&_[data-slot=date-picker-trigger]]:shadow-[inset_0_0_0_1px_var(--border)] [&_[data-slot=date-picker-trigger]_svg]:size-4',
    ],
    fieldText: 'min-w-0 flex-1 truncate text-start data-placeholder:text-muted-foreground',
    trigger:
      'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none transition-[background-color,color,scale] duration-150 hover:bg-foreground/[0.07] hover:text-foreground active:scale-90 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-5',
    positioner: 'z-50 outline-none',
    content:
      'origin-(--transform-origin) outline-none transition-[opacity,scale] duration-[380ms] ease-[cubic-bezier(0.23,1.1,0.32,1)] data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-75 data-ending-style:opacity-0 motion-reduce:transition-none',
    sphere: 'relative size-[380px] select-none',
    ball: 'absolute left-[74px] top-[74px] size-[232px] touch-none cursor-grab overflow-hidden rounded-full bg-background shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45)] outline-none active:cursor-grabbing dark:shadow-[0_24px_60px_-24px_rgb(0_0_0/0.9),inset_0_0_0_1px_var(--color-border)]',
    arcInput:
      'absolute left-[55px] top-[69px] h-9 w-24 -rotate-45 bg-transparent text-transparent caret-foreground outline-none',
    fan: 'relative flex w-[300px] select-none flex-col items-center',
    fanArch: 'relative h-[142px] w-[300px] touch-none cursor-grab overflow-hidden active:cursor-grabbing',
    fanBar:
      'relative z-10 -mt-px flex h-12 w-[300px] items-center gap-2 rounded-full border bg-popover ps-4 pe-1.5 text-sm shadow-[0_10px_24px_-12px_rgb(0_0_0/0.18)]',
    panel:
      'w-[272px] rounded-2xl border bg-popover p-3 text-popover-foreground shadow-[0_16px_40px_-20px_rgb(0_0_0/0.25)]',
    panelDay:
      'flex h-[34px] items-center justify-center rounded-full text-[13px] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring',
    strip:
      'inline-flex h-auto items-center gap-[3px] rounded-full border bg-popover p-[6px] shadow-[0_10px_24px_-12px_rgb(0_0_0/0.18)]',
  },
});

interface PickerContextValue {
  mode: 'single' | 'range';
  value: DateValue;
  choose: (date: Date) => void;
  allowed: (date: Date) => boolean;
  today: Date;
  weekStartsOn: 0 | 1;
  locale: string;
  min?: Date;
  max?: Date;
}

const PickerContext = createContext<PickerContextValue | null>(null);
function usePicker(part: string): PickerContextValue {
  const value = useContext(PickerContext);
  if (!value) throw new Error(`${part} must be used inside <DatePicker>.`);
  return value;
}

function rangeOf(value: DateValue): DateRange | null {
  return value instanceof Date || !value ? null : value;
}
function selectedOf(value: DateValue): Date | null {
  return value instanceof Date ? value : (value?.from ?? null);
}

export interface DatePickerProps extends Omit<Popover.Root.Props, 'children'> {
  /** Choose one day or a span. Default `single`. */
  mode?: 'single' | 'range';
  /** The held day or range; `null` means none. */
  value?: DateValue;
  /** The initial day or range when the caller does not hold it. */
  defaultValue?: DateValue;
  /** Called whenever a day or range changes. */
  onValueChange?: (value: DateValue) => void;
  /** The earliest day that can be chosen. */
  min?: Date;
  /** The latest day that can be chosen. */
  max?: Date;
  /** Further days that cannot be chosen. */
  isDisabled?: (date: Date) => boolean;
  /** The current day, for marking and relative searches. Default the actual day. */
  today?: Date;
  /** First weekday, Sunday or Monday. Default Monday. */
  weekStartsOn?: 0 | 1;
  /** Locale for month and weekday names. Digits remain Latin. Default `en-GB`. */
  locale?: string;
  /** Whether the popover is open when held by the caller. */
  open?: boolean;
  /** Initial open state when not held. */
  defaultOpen?: boolean;
  /** Called when the popover opens or closes. */
  onOpenChange?: Popover.Root.Props['onOpenChange'];
  /** The picker parts. */
  children?: ReactNode;
}

function DatePickerRoot({
  mode = 'single',
  value: held,
  defaultValue = null,
  onValueChange,
  min,
  max,
  isDisabled,
  today,
  weekStartsOn = 1,
  locale = 'en-GB',
  open: heldOpen,
  defaultOpen = false,
  onOpenChange,
  children,
  ...props
}: DatePickerProps) {
  const [ownValue, setOwnValue] = useState<DateValue>(defaultValue);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const value = held === undefined ? ownValue : held;
  const open = heldOpen === undefined ? ownOpen : heldOpen;
  const current = today ?? new Date();
  const allowed = useCallback(
    (date: Date) => (!min || day(date) >= day(min)) && (!max || day(date) <= day(max)) && !isDisabled?.(date),
    [min, max, isDisabled],
  );
  const choose = useCallback(
    (date: Date) => {
      if (!allowed(date)) return;
      let next: DateValue = day(date);
      if (mode === 'range') {
        const old = rangeOf(value);
        next =
          old && !old.to && day(date) >= day(old.from) ? { from: day(old.from), to: day(date) } : { from: day(date) };
      }
      if (held === undefined) setOwnValue(next);
      onValueChange?.(next);
    },
    [allowed, mode, value, held, onValueChange],
  );
  return (
    <PickerContext.Provider value={{ mode, value, choose, allowed, today: current, weekStartsOn, locale, min, max }}>
      <Popover.Root
        open={open}
        onOpenChange={(next, details) => {
          if (heldOpen === undefined) setOwnOpen(next);
          onOpenChange?.(next, details);
        }}
        {...props}
      >
        {children}
      </Popover.Root>
    </PickerContext.Provider>
  );
}
DatePickerRoot.displayName = 'DatePicker';

export interface DatePickerFieldProps extends React.ComponentProps<'div'> {
  /** Text shown until a day is chosen. */
  placeholder?: string;
  /** Usually a `DatePicker.Trigger`. */
  children?: ReactNode;
}
function DatePickerField({ placeholder = 'Pick a date', children, className, ...props }: DatePickerFieldProps) {
  const { value, mode, locale } = usePicker('DatePicker.Field');
  const text =
    mode === 'range' && rangeOf(value)
      ? formatRange(rangeOf(value)!.from, rangeOf(value)!.to, locale)
      : selectedOf(value)
        ? formatDate(selectedOf(value)!, locale)
        : placeholder;
  return (
    <div data-slot="date-picker-field" className={pickerVariants().field({ className })} {...props}>
      <CalendarIcon size={16} />
      <span className={pickerVariants().fieldText()} data-placeholder={!value || undefined}>
        {text}
      </span>
      {children}
    </div>
  );
}
DatePickerField.displayName = 'DatePicker.Field';

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="hidden in-data-[slot=date-picker-field]:block">
      <path
        d="M18 9C18 9 13.581 15 12 15C10.419 15 6 9 6 9"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function CalendarIcon({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M16 2V6M8 2V6M13 4H11C7.22 4 5.34 4 4.17 5.17C3 6.34 3 8.22 3 12V14C3 17.77 3 19.65 4.17 20.82C5.34 22 7.22 22 11 22H13C16.77 22 18.65 22 19.82 20.82C21 19.65 21 17.77 21 14V12C21 8.22 21 6.34 19.82 5.17C18.65 4 16.77 4 13 4Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
      <path d="M3 10H21" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      <path
        d="M12.12 14H12M12.12 18H12M7.62 14H7.5M7.62 18H7.5M16.62 14H16.5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export interface DatePickerTriggerProps extends Popover.Trigger.Props {
  /** Extra classes for the calendar button. */
  className?: string;
}
function DatePickerTrigger({ className, children, ...props }: DatePickerTriggerProps) {
  usePicker('DatePicker.Trigger');
  return (
    <Popover.Trigger
      data-slot="date-picker-trigger"
      aria-label={children ? undefined : 'Choose a date'}
      className={pickerVariants().trigger({ className })}
      {...props}
    >
      {children ?? (
        <>
          <CalendarIcon className="in-data-[slot=date-picker-field]:hidden" />
          <ChevronIcon />
        </>
      )}
    </Popover.Trigger>
  );
}
DatePickerTrigger.displayName = 'DatePicker.Trigger';

export interface DatePickerContentProps extends Popover.Popup.Props {
  /** Side of the trigger. Default top. */
  side?: Popover.Positioner.Props['side'];
  /** Alignment along that side. Default end. */
  align?: Popover.Positioner.Props['align'];
  /** Gap from the trigger in pixels. Default 10. */
  sideOffset?: number;
  /** Centre the content over its trigger. */
  over?: boolean;
  /** Portal container. Default document body. */
  container?: Popover.Portal.Props['container'];
  /** Extra classes for the popup. */
  className?: string;
}
function DatePickerContent({
  side = 'top',
  align = 'end',
  sideOffset = 10,
  over = false,
  container,
  className,
  ...props
}: DatePickerContentProps) {
  return (
    <Popover.Portal container={container}>
      <Popover.Positioner
        side={over ? 'bottom' : side}
        align={over ? 'center' : align}
        sideOffset={over ? ({ anchor, positioner }) => -(anchor.height + positioner.height) / 2 : sideOffset}
        collisionPadding={8}
        collisionAvoidance={over ? { side: 'none', align: 'none' } : undefined}
        className={pickerVariants().positioner()}
      >
        <Popover.Popup data-slot="date-picker-content" className={pickerVariants().content({ className })} {...props} />
      </Popover.Positioner>
    </Popover.Portal>
  );
}
DatePickerContent.displayName = 'DatePicker.Content';

// The drawing measures angles from the top, clockwise.
const RB = 116;
function pol(radius: number, angle: number, centre = 190) {
  const radians = ((angle - 90) * Math.PI) / 180;
  return { x: centre + radius * Math.cos(radians), y: centre + radius * Math.sin(radians) };
}
function arc(radius: number, from: number, to: number, back = false) {
  const a = pol(radius, back ? to : from);
  const b = pol(radius, back ? from : to);
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} A${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} ${back ? 0 : 1} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}
function monthAt(date: Date, change: number) {
  return new Date(date.getFullYear(), date.getMonth() + change, 1);
}
function mark(date: Date, picker: PickerContextValue) {
  const selected = picker.mode === 'range' ? rangeOf(picker.value) : null;
  const single = picker.mode === 'single' ? selectedOf(picker.value) : null;
  const end = !!selected && (sameDay(date, selected.from) || sameDay(date, selected.to));
  const between = !!selected?.to && day(date) > day(selected.from) && day(date) < day(selected.to);
  return { chosen: end || sameDay(date, single), between, today: sameDay(date, picker.today) };
}
function useWeekTurn(initial: Date, weekStartsOn: 0 | 1) {
  const [week, setWeek] = useState(() => startOfWeek(initial, weekStartsOn));
  const [motion, setMotion] = useState(0);
  const animation = useRef({ value: 0, velocity: 0, frame: 0 });
  const reduced = useRef(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      reduced.current = query.matches;
    };
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    setWeek(startOfWeek(initial, weekStartsOn));
  }, [initial.getTime(), weekStartsOn]);
  const turn = useCallback((steps: number) => {
    if (!steps) return;
    setWeek((old) => addDays(old, steps * 7));
    if (reduced.current) {
      setMotion(0);
      return;
    }
    cancelAnimationFrame(animation.current.frame);
    animation.current.value = Math.sign(steps) * Math.min(Math.abs(steps), 2);
    animation.current.velocity = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const next = follow(
        animation.current.value,
        animation.current.velocity,
        0,
        180,
        Math.min((now - last) / 1000, 0.05),
      );
      last = now;
      animation.current.value = next.value;
      animation.current.velocity = next.velocity;
      setMotion(next.value);
      if (Math.abs(next.value) > 0.001 || Math.abs(next.velocity) > 0.01)
        animation.current.frame = requestAnimationFrame(frame);
      else setMotion(0);
    };
    animation.current.frame = requestAnimationFrame(frame);
  }, []);
  // A wheel turns a week for each notch, and a trackpad a week for each 40 pixels of travel.
  const wheelBy = useRef(0);
  const wheel = useWheel((event) => {
    event.preventDefault();
    wheelBy.current += event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY;
    const weeks = Math.trunc(wheelBy.current / 40);
    if (weeks === 0) return;
    wheelBy.current -= weeks * 40;
    turn(weeks);
  });
  useEffect(() => () => cancelAnimationFrame(animation.current.frame), []);
  return { week, setWeek, motion, turn, wheel };
}

export interface DatePickerSphereProps extends React.ComponentProps<'div'> {
  /** Extra classes for the 380 by 380 sphere. */
  className?: string;
}
function DatePickerSphere({ className, ...props }: DatePickerSphereProps) {
  const picker = usePicker('DatePicker.Sphere');
  const selected = selectedOf(picker.value) ?? picker.today;
  const { week, setWeek, motion, turn, wheel } = useWeekTurn(selected, picker.weekStartsOn);
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const id = useId().replace(/:/g, '');
  const drag = useRef<number | null>(null);
  // The day the keyboard is on, ringed while the drum has focus from the keyboard.
  const [active, setActive] = useState(selected);
  const [keyed, setKeyed] = useState(false);
  useEffect(() => setActive(selected), [selected.getTime()]);
  const middle = addDays(week, 3);
  const month = new Date(middle.getFullYear(), middle.getMonth(), 1);
  const weekdays = weekdayHeads(
    Array.from({ length: 7 }, (_, col) => addDays(week, col)),
    picker.locale,
  );
  const rows = Array.from({ length: 4 }, (_, i) => i - 1);
  const range = picker.mode === 'range' ? rangeOf(picker.value) : null;
  const name = range?.to
    ? formatRange(range.from, range.to, picker.locale)
    : `${formatDate(selected, picker.locale, { weekday: 'long' })}, ${formatDate(selected, picker.locale, { day: 'numeric', month: 'long' })}`;
  const pill = range?.to
    ? `${range.from.getDate()} – ${range.to.getDate()} ${formatDate(range.to, picker.locale, { month: 'short' })}`
    : formatDate(selected, picker.locale, { weekday: 'short', day: 'numeric', month: 'short' });
  const jump = (date: Date) => setWeek(startOfWeek(date, picker.weekStartsOn));
  return (
    <div
      ref={wheel}
      data-slot="date-picker-sphere"
      className={pickerVariants().sphere({ className })}
      onPointerDown={(event) => {
        drag.current = event.clientY;
      }}
      onPointerMove={(event) => {
        if (
          drag.current !== null &&
          Math.abs(event.clientY - drag.current) > 12 &&
          !event.currentTarget.hasPointerCapture(event.pointerId)
        )
          event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerUp={(event) => {
        if (drag.current !== null) {
          const distance = drag.current - event.clientY;
          if (Math.abs(distance) > 12) turn(Math.round(distance / 40) || Math.sign(distance));
          drag.current = null;
        }
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      {...props}
    >
      <div
        data-slot="date-picker-ball"
        className={pickerVariants().ball()}
        role="group"
        aria-roledescription="calendar"
        aria-label={formatDate(month, picker.locale, { month: 'long', year: 'numeric' })}
        tabIndex={0}
        onFocus={(event) => setKeyed(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setKeyed(false)}
        onKeyDown={(event) => {
          // The arrows move a day across and a week up and down, the page keys a month, and Enter chooses.
          const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
          const months = { PageUp: -1, PageDown: 1 }[event.key];
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (picker.allowed(active)) picker.choose(active);
            return;
          }
          if (by === undefined && months === undefined) return;
          event.preventDefault();
          const next =
            by !== undefined
              ? addDays(active, by)
              : new Date(active.getFullYear(), active.getMonth() + months!, active.getDate());
          setKeyed(true);
          setActive(next);
          const weeks = Math.round(
            (startOfWeek(next, picker.weekStartsOn).getTime() - week.getTime()) / (7 * 24 * 60 * 60 * 1000),
          );
          if (weeks) turn(weeks);
        }}
      />
      <span role="status" className="sr-only">
        {keyed
          ? `${formatDate(active, picker.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${mark(active, picker).chosen ? ', chosen' : ''}`
          : ''}
      </span>
      <svg
        width="380"
        height="380"
        className="pointer-events-none absolute inset-0 overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={`${id}-clip`}>
            <circle cx="190" cy="190" r={RB - 2} />
          </clipPath>
          <path id={`${id}-pill`} d={arc(RB + 28 - 4.5, -80 + 13, -22 + 4)} />
          <path id={`${id}-name`} d={arc(RB + 24, 140, 220, true)} />
        </defs>
        {weekdays.map((label, col) => (
          <text
            key={col}
            x={190 + (col - 3) * 27}
            y="124"
            textAnchor="middle"
            className="fill-muted-foreground text-[10.5px] font-semibold"
            opacity={addDays(week, col).getDay() % 6 === 0 ? 0.7 : 1}
            // The columns are 27 apart, so a long name is drawn narrower rather than over the next one.
            {...(label.length > 4 ? { textLength: 24, lengthAdjust: 'spacingAndGlyphs' as const } : {})}
          >
            {label}
          </text>
        ))}
        <g clipPath={`url(#${id}-clip)`}>
          {rows.map((k) => {
            const pos = drumPosition(k + motion);
            const dates = Array.from({ length: 7 }, (_, col) => addDays(week, k * 7 + col));
            const start =
              range?.from &&
              dates.findIndex(
                (d) => sameDay(d, range.from) || (!!range.to && day(d) > day(range.from) && day(d) < day(range.to!)),
              );
            const end =
              range?.to &&
              [...dates]
                .reverse()
                .findIndex((d) => sameDay(d, range.to!) || (day(d) > day(range.from) && day(d) < day(range.to!)));
            const last = typeof end === 'number' && end >= 0 ? 6 - end : -1;
            return (
              <g
                key={k}
                transform={`translate(190 ${pos.y}) scale(${pos.sx} ${pos.sy}) translate(-190 0)`}
                opacity={k === 0 ? 1 : Math.abs(k) === 1 ? 0.85 : 0.5}
              >
                {typeof start === 'number' && start >= 0 && last >= start && (
                  <rect
                    x={190 + (start - 3) * 27 - 14}
                    y="-14"
                    width={(last - start) * 27 + 28}
                    height="28"
                    rx="14"
                    className="fill-info/16"
                  />
                )}
                {dates.map((date, col) => {
                  const state = mark(date, picker);
                  const other = date.getMonth() !== month.getMonth() || date.getFullYear() !== month.getFullYear();
                  const x = 190 + (col - 3) * 27;
                  return (
                    <g key={col}>
                      {state.chosen && (
                        <circle
                          cx={x}
                          cy="0"
                          r="15"
                          className={picker.mode === 'range' ? 'fill-info' : 'fill-primary'}
                        />
                      )}
                      {state.today && !state.chosen && (
                        <circle cx={x} cy="0" r="14" fill="none" className="stroke-info" strokeWidth="1.5" />
                      )}
                      {keyed && sameDay(date, active) && (
                        <circle cx={x} cy="0" r="17" fill="none" className="stroke-ring" strokeWidth="2" />
                      )}
                      <text
                        x={x}
                        y="5"
                        textAnchor="middle"
                        className={`text-[14px] ${state.chosen ? 'fill-primary-foreground font-semibold' : state.between ? 'fill-info' : date.getDay() % 6 === 0 || other ? 'fill-muted-foreground' : 'fill-foreground'}`}
                        opacity={other ? 0.5 : 1}
                      >
                        {date.getDate()}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>
        <path d={arc(RB + 28, -80, -22)} fill="none" className="stroke-border" strokeWidth="35" strokeLinecap="round" />
        <path
          d={arc(RB + 28, -80, -22)}
          fill="none"
          className="stroke-popover"
          strokeWidth="33"
          strokeLinecap="round"
        />
        <g transform="translate(44.8 140.4) rotate(-73 7.5 7.5)" className="text-muted-foreground">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <path
              d="M17 17L21 21M19 11C19 6.58 15.41 3 11 3C6.58 3 3 6.58 3 11C3 15.41 6.58 19 11 19C15.41 19 19 15.41 19 11Z"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </svg>
        </g>
        <text className="fill-foreground text-[14px] font-medium">
          <textPath href={`#${id}-pill`}>{query || pill}</textPath>
        </text>
        <text className="fill-muted-foreground text-[13px] font-medium" textAnchor="middle">
          <textPath href={`#${id}-name`} startOffset="50%">
            {name}
          </textPath>
        </text>
      </svg>
      <input
        ref={input}
        data-slot="date-picker-search"
        className={pickerVariants().arcInput()}
        aria-label="Type a date"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            const parsed = parseDate(query, picker.today, picker.locale);
            if (parsed && picker.allowed(parsed)) {
              picker.choose(parsed);
              jump(parsed);
              setQuery('');
            }
          }
        }}
      />
      {Array.from({ length: 7 }, (_, i) => {
        const date = monthAt(month, i - 3);
        const p = pol(RB + 34, 38 + i * 15);
        const active = i === 3;
        return (
          <button
            key={i}
            data-slot="date-picker-month"
            type="button"
            aria-label={formatDate(date, picker.locale, { month: 'long', year: 'numeric' })}
            aria-current={active ? 'date' : undefined}
            onClick={() => jump(date)}
            className={`absolute flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? 'border bg-muted font-semibold text-foreground' : 'text-muted-foreground hover:bg-muted'}`}
            style={{ left: p.x, top: p.y }}
          >
            {formatDate(date, picker.locale, { month: 'short' })}
          </button>
        );
      })}
      {[-1, 0, 1].map((shift, i) => {
        const p = pol(RB + 28, 252 - i * 15);
        const year = month.getFullYear() + shift;
        return (
          <button
            key={year}
            data-slot="date-picker-year"
            type="button"
            aria-label={String(year)}
            aria-current={shift === 0 ? 'date' : undefined}
            onClick={() => jump(new Date(year, month.getMonth(), 1))}
            className={`absolute h-5 w-[38px] -translate-x-1/2 -translate-y-1/2 rounded-full text-[11px] outline-none focus-visible:ring-2 focus-visible:ring-ring ${shift === 0 ? 'border bg-muted font-semibold text-foreground' : 'text-muted-foreground hover:bg-muted'}`}
            style={{ left: p.x, top: p.y }}
          >
            {year}
          </button>
        );
      })}
      <div
        data-slot="date-picker-days"
        className="pointer-events-none absolute left-[74px] top-[74px] size-[232px] rounded-full"
      >
        {rows.flatMap((k) => {
          const pos = drumPosition(k + motion);
          return Array.from({ length: 7 }, (_, col) => {
            const date = addDays(week, k * 7 + col);
            const x = 190 + (col - 3) * 27 * pos.sx;
            const y = pos.y;
            return (
              <button
                key={`${k}-${col}`}
                type="button"
                disabled={!picker.allowed(date)}
                aria-label={formatDate(date, picker.locale, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
                aria-pressed={mark(date, picker).chosen}
                onClick={() => picker.choose(date)}
                className="pointer-events-auto absolute size-[25px] -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
                style={{ left: x - 74, top: y - 74 }}
              />
            );
          });
        })}
      </div>
    </div>
  );
}
DatePickerSphere.displayName = 'DatePicker.Sphere';

export interface DatePickerFanProps extends React.ComponentProps<'div'> {
  /** Extra classes for the half wheel. */
  className?: string;
}
function DatePickerFan({ className, ...props }: DatePickerFanProps) {
  const picker = usePicker('DatePicker.Fan');
  const selected = selectedOf(picker.value) ?? picker.today;
  const [first, setFirst] = useState(() => startOfWeek(selected, picker.weekStartsOn));
  const drag = useRef<number | null>(null);
  return (
    <div data-slot="date-picker-fan" className={pickerVariants().fan({ className })} {...props}>
      <div
        data-slot="date-picker-fan-arch"
        className={pickerVariants().fanArch()}
        onPointerDown={(event) => {
          drag.current = event.clientX;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={(event) => {
          if (drag.current !== null && Math.abs(event.clientX - drag.current) > 24)
            setFirst((old) => addDays(old, event.clientX < drag.current! ? 7 : -7));
          drag.current = null;
        }}
      >
        <div className="absolute left-[14px] top-[6px] size-[272px] rounded-full border bg-popover" />
        <div className="absolute left-[104px] top-[96px] size-[92px] rounded-full bg-muted" />
        <svg width="300" height="142" className="pointer-events-none absolute inset-0">
          {Array.from({ length: 14 }, (_, i) => {
            const date = addDays(first, i);
            const p = pol(106, -84 + i * 12.9, 150);
            const w = pol(128, -84 + i * 12.9, 150);
            const chosen = mark(date, picker).chosen;
            return (
              <g key={i}>
                {chosen && (
                  <circle cx={p.x} cy={p.y} r="13" className={picker.mode === 'range' ? 'fill-info' : 'fill-primary'} />
                )}
                <text
                  x={p.x}
                  y={p.y + 4}
                  textAnchor="middle"
                  className={`text-[12px] ${chosen ? 'fill-primary-foreground font-semibold' : date.getDay() === 0 || date.getDay() === 6 ? 'fill-muted-foreground' : 'fill-foreground'}`}
                >
                  {date.getDate()}
                </text>
                <text x={w.x} y={w.y + 3} textAnchor="middle" className="fill-muted-foreground text-[9.5px]">
                  {formatDate(date, picker.locale, { weekday: 'narrow' })}
                </text>
              </g>
            );
          })}
          <text x="150" y="126" textAnchor="middle" className="fill-foreground text-[13px] font-semibold">
            {formatDate(first, picker.locale, { month: 'short' })}
          </text>
        </svg>
        {Array.from({ length: 14 }, (_, i) => {
          const date = addDays(first, i);
          const p = pol(106, -84 + i * 12.9, 150);
          return (
            <button
              key={i}
              type="button"
              disabled={!picker.allowed(date)}
              aria-label={formatDate(date, picker.locale)}
              onClick={() => picker.choose(date)}
              className="absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full disabled:pointer-events-none"
              style={{ left: p.x, top: p.y }}
            />
          );
        })}
      </div>
      <div data-slot="date-picker-fan-field" className={pickerVariants().fanBar()}>
        <span className="text-muted-foreground">
          <CalendarIcon size={16} />
        </span>
        <span className="min-w-0 flex-1 truncate">{formatDate(selected, picker.locale)}</span>
        <button
          type="button"
          onClick={() => {
            picker.choose(picker.today);
            setFirst(startOfWeek(picker.today, picker.weekStartsOn));
          }}
          className="rounded-full border bg-muted px-[10px] py-[6px] text-[12px]"
        >
          Today
        </button>
      </div>
    </div>
  );
}
DatePickerFan.displayName = 'DatePicker.Fan';

/** Text the Panel reads out, for translating. Each has an English default. */
export interface DatePickerPanelLabels {
  /** The arrow back a month. Default `Previous month`. */
  previousMonth?: string;
  /** The arrow on a month. Default `Next month`. */
  nextMonth?: string;
  /** The arrow back a year, over the months. Default `Previous year`. */
  previousYear?: string;
  /** The arrow on a year, over the months. Default `Next year`. */
  nextYear?: string;
  /** The arrow back a page, over the years. Default `Earlier years`. */
  previousYears?: string;
  /** The arrow on a page, over the years. Default `Later years`. */
  nextYears?: string;
  /** Added to the heading's name: it opens the years. Default `choose a year`. */
  chooseYear?: string;
  /** Added to the year heading's name: it goes back to the days. Default `back to the days`. */
  backToDays?: string;
}

const PANEL_LABELS: Required<DatePickerPanelLabels> = {
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  previousYears: 'Earlier years',
  nextYears: 'Later years',
  chooseYear: 'choose a year',
  backToDays: 'back to the days',
};

/** Years on one page of the year view: five rows of four. */
const YEAR_PAGE = 20;

export interface DatePickerPanelProps extends React.ComponentProps<'div'> {
  /** Optional day shortcuts under the grid. */
  presets?: { label: string; value: Date }[];
  /** Text the Panel reads out, for a locale other than English. */
  labels?: DatePickerPanelLabels;
  /** Extra classes for the card. */
  className?: string;
}

type PanelView = 'days' | 'months' | 'years';

function PanelArrow({
  back,
  label,
  disabled,
  onClick,
}: {
  back?: boolean;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-7 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-4 rtl:-scale-x-100">
        <path
          d={back ? 'M15 6C15 6 9 10.419 9 12C9 13.581 15 18 15 18' : 'M9 6C9 6 15 10.419 15 12C15 13.581 9 18 9 18'}
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      </svg>
    </button>
  );
}

/**
 * A month as a grid, with a year view and a month view behind its heading.
 * The days are one tab stop: the arrow keys move a day or a week, Home and
 * End go to the ends of the week, Page Up and Page Down a month, and with
 * Shift a year. Days that cannot be chosen are stepped over.
 */
function DatePickerPanel({ presets = [], labels, className, ...props }: DatePickerPanelProps) {
  const picker = usePicker('DatePicker.Panel');
  const text = { ...PANEL_LABELS, ...labels };
  const selected = selectedOf(picker.value);
  const [view, setView] = useState<PanelView>('days');
  const [active, setActive] = useState(() => day(selected ?? picker.today));
  const body = useRef<HTMLDivElement>(null);
  // Set when the panel itself moved the focus target, so the effect below follows it with the focus.
  const moved = useRef(false);

  // A day chosen elsewhere, such as typed into the field, brings its month here.
  const selectedTime = selected?.getTime();
  useEffect(() => {
    if (selectedTime !== undefined) setActive(new Date(selectedTime));
  }, [selectedTime]);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    body.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  });

  const go = (next: Date, nextView: PanelView = view) => {
    moved.current = true;
    setActive(next);
    setView(nextView);
  };

  const { min, max } = picker;
  const yearOut = (year: number) => (!!min && year < min.getFullYear()) || (!!max && year > max.getFullYear());
  const monthOut = (year: number, month: number) =>
    (!!min && year * 12 + month < min.getFullYear() * 12 + min.getMonth()) ||
    (!!max && year * 12 + month > max.getFullYear() * 12 + max.getMonth());
  const inBounds = (date: Date) => (!min || day(date) >= day(min)) && (!max || day(date) <= day(max));

  const month = new Date(active.getFullYear(), active.getMonth(), 1);
  const weeks = weeksOfMonth(month, picker.weekStartsOn);
  const caption = formatDate(month, picker.locale, { month: 'long', year: 'numeric' });
  // The tab stop: the active day, or the first day of the month that can be chosen.
  const inMonth = weeks.flat().filter((date) => date.getMonth() === month.getMonth());
  const stop = picker.allowed(active) ? active : inMonth.find((date) => picker.allowed(date));

  /** The next day `step` reaches that can be chosen, or `from` when there is none before the bounds. */
  const seek = (from: Date, step: (date: Date) => Date) => {
    let date = step(from);
    for (let i = 0; i < 400 && inBounds(date); i += 1) {
      if (picker.allowed(date)) return date;
      date = step(date);
    }
    return from;
  };

  const onDayKey = (event: React.KeyboardEvent<HTMLElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const from = stop ?? active;
    const weekStart = startOfWeek(from, picker.weekStartsOn);
    let next: Date | undefined;
    switch (event.key) {
      case 'ArrowLeft':
        next = seek(from, (date) => addDays(date, rtl ? 1 : -1));
        break;
      case 'ArrowRight':
        next = seek(from, (date) => addDays(date, rtl ? -1 : 1));
        break;
      case 'ArrowUp':
        next = seek(from, (date) => addDays(date, -7));
        break;
      case 'ArrowDown':
        next = seek(from, (date) => addDays(date, 7));
        break;
      case 'Home':
        next = picker.allowed(weekStart) ? weekStart : from;
        break;
      case 'End':
        next = picker.allowed(addDays(weekStart, 6)) ? addDays(weekStart, 6) : from;
        break;
      case 'PageUp':
      case 'PageDown': {
        const count = (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1);
        const target = addMonths(from, count);
        next = picker.allowed(target) ? target : seek(target, (date) => addDays(date, count < 0 ? -1 : 1));
        if (!inBounds(next)) next = from;
        break;
      }
      default:
        return;
    }
    event.preventDefault();
    go(next);
  };

  /** Arrow keys over the month and year views: a cell across, a row up or down, and a page. */
  const onCellKey = (
    event: React.KeyboardEvent<HTMLElement>,
    columns: number,
    page: number,
    unit: 'month' | 'year',
  ) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const by = {
      ArrowLeft: rtl ? 1 : -1,
      ArrowRight: rtl ? -1 : 1,
      ArrowUp: -columns,
      ArrowDown: columns,
      PageUp: -page,
      PageDown: page,
    }[event.key];
    if (event.key === 'Escape') {
      // Back to the days rather than closing the popover round the panel.
      event.preventDefault();
      event.stopPropagation();
      go(active, 'days');
      return;
    }
    if (by === undefined) return;
    event.preventDefault();
    const next = addMonths(active, unit === 'year' ? by * 12 : by);
    if (unit === 'year' ? yearOut(next.getFullYear()) : monthOut(next.getFullYear(), next.getMonth())) return;
    go(next);
  };

  const pageStart = active.getFullYear() - (((active.getFullYear() % YEAR_PAGE) + YEAR_PAGE) % YEAR_PAGE);
  const cell =
    'flex h-10 items-center justify-center rounded-full text-[13px] tabular-nums outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40';

  let heading: ReactNode;
  let content: ReactNode;
  if (view === 'days') {
    heading = (
      <>
        <PanelArrow
          back
          label={text.previousMonth}
          disabled={monthOut(month.getFullYear(), month.getMonth() - 1)}
          onClick={() => setActive((old) => addMonths(old, -1))}
        />
        <button
          type="button"
          data-slot="date-picker-panel-caption"
          aria-label={`${caption}, ${text.chooseYear}`}
          onClick={() => go(active, 'years')}
          className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[14px] font-semibold outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          {caption}
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-3.5 text-muted-foreground">
            <path
              d="M18 9C18 9 13.581 15 12 15C10.419 15 6 9 6 9"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </svg>
        </button>
        <PanelArrow
          label={text.nextMonth}
          disabled={monthOut(month.getFullYear(), month.getMonth() + 1)}
          onClick={() => setActive((old) => addMonths(old, 1))}
        />
      </>
    );
    content = (
      <div role="grid" aria-label={caption} onKeyDown={onDayKey}>
        <div role="row" className="mb-[2px] grid grid-cols-7 text-center text-[11px] font-medium text-muted-foreground">
          {weekdayHeads(weeks[0]!, picker.locale).map((head, i) => (
            <span
              key={i}
              role="columnheader"
              aria-label={formatDate(weeks[0]![i]!, picker.locale, { weekday: 'long' })}
              className="truncate py-1"
            >
              {head}
            </span>
          ))}
        </div>
        {weeks.map((week, row) => (
          <div key={row} role="row" className="grid grid-cols-7">
            {week.map((date, i) => {
              const state = mark(date, picker);
              const other = date.getMonth() !== month.getMonth();
              return (
                <div key={i} role="gridcell" aria-selected={state.chosen || state.between}>
                  <button
                    data-slot="date-picker-panel-day"
                    type="button"
                    tabIndex={sameDay(date, stop) ? 0 : -1}
                    disabled={!picker.allowed(date)}
                    aria-label={formatDate(date, picker.locale, {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                    aria-pressed={state.chosen}
                    aria-current={state.today ? 'date' : undefined}
                    onClick={() => {
                      setActive(date);
                      picker.choose(date);
                    }}
                    className={pickerVariants().panelDay({
                      className: `w-full ${state.chosen ? (picker.mode === 'range' ? 'bg-info text-primary-foreground font-semibold' : 'bg-primary text-primary-foreground font-semibold') : state.between ? 'bg-info/16 text-info' : other ? 'text-muted-foreground opacity-50' : date.getDay() === 0 || date.getDay() === 6 ? 'text-muted-foreground' : ''} ${state.today && !state.chosen ? 'ring-[1.5px] ring-info' : ''}`,
                    })}
                  >
                    {date.getDate()}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  } else if (view === 'years') {
    const years = Array.from({ length: YEAR_PAGE }, (_, i) => pageStart + i);
    heading = (
      <>
        <PanelArrow
          back
          label={text.previousYears}
          disabled={yearOut(pageStart - 1)}
          onClick={() => setActive((old) => addMonths(old, -12 * YEAR_PAGE))}
        />
        <span className="text-[14px] font-semibold tabular-nums" aria-live="polite">
          {pageStart} – {pageStart + YEAR_PAGE - 1}
        </span>
        <PanelArrow
          label={text.nextYears}
          disabled={yearOut(pageStart + YEAR_PAGE)}
          onClick={() => setActive((old) => addMonths(old, 12 * YEAR_PAGE))}
        />
      </>
    );
    content = (
      <div
        role="listbox"
        aria-label={text.chooseYear}
        className="grid h-[228px] grid-cols-4 content-center gap-y-1"
        onKeyDown={(event) => onCellKey(event, 4, YEAR_PAGE, 'year')}
      >
        {years.map((year) => {
          const chosen = selected?.getFullYear() === year;
          return (
            <button
              key={year}
              type="button"
              role="option"
              data-slot="date-picker-panel-year"
              aria-selected={chosen}
              tabIndex={year === active.getFullYear() ? 0 : -1}
              disabled={yearOut(year)}
              onClick={() => go(addMonths(active, (year - active.getFullYear()) * 12), 'months')}
              className={`${cell} ${chosen ? 'bg-primary font-semibold text-primary-foreground hover:bg-primary' : year === picker.today.getFullYear() ? 'ring-[1.5px] ring-info' : ''}`}
            >
              {year}
            </button>
          );
        })}
      </div>
    );
  } else {
    const year = active.getFullYear();
    heading = (
      <>
        <PanelArrow
          back
          label={text.previousYear}
          disabled={yearOut(year - 1)}
          onClick={() => setActive((old) => addMonths(old, -12))}
        />
        <button
          type="button"
          data-slot="date-picker-panel-caption"
          aria-label={`${year}, ${text.backToDays}`}
          onClick={() => go(active, 'days')}
          className="inline-flex h-7 items-center rounded-full px-2.5 text-[14px] font-semibold tabular-nums outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          {year}
        </button>
        <PanelArrow
          label={text.nextYear}
          disabled={yearOut(year + 1)}
          onClick={() => setActive((old) => addMonths(old, 12))}
        />
      </>
    );
    content = (
      <div
        role="listbox"
        aria-label={String(year)}
        className="grid h-[228px] grid-cols-3 content-center gap-y-2"
        onKeyDown={(event) => onCellKey(event, 3, 12, 'month')}
      >
        {Array.from({ length: 12 }, (_, index) => {
          const date = new Date(year, index, 1);
          const chosen = selected?.getFullYear() === year && selected.getMonth() === index;
          const current = picker.today.getFullYear() === year && picker.today.getMonth() === index;
          return (
            <button
              key={index}
              type="button"
              role="option"
              data-slot="date-picker-panel-month"
              aria-selected={chosen}
              aria-label={formatDate(date, picker.locale, { month: 'long', year: 'numeric' })}
              tabIndex={index === active.getMonth() ? 0 : -1}
              disabled={monthOut(year, index)}
              onClick={() => go(addMonths(active, index - active.getMonth()), 'days')}
              className={`${cell} ${chosen ? 'bg-primary font-semibold text-primary-foreground hover:bg-primary' : current ? 'ring-[1.5px] ring-info' : ''}`}
            >
              {formatDate(date, picker.locale, { month: 'short' })}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div data-slot="date-picker-panel" className={pickerVariants().panel({ className })} {...props}>
      <div className="mb-2 flex items-center justify-between">{heading}</div>
      <div ref={body}>{content}</div>
      {presets.length > 0 && (
        <div data-slot="date-picker-presets" className="mt-[10px] flex flex-wrap gap-[6px] border-t pt-[10px]">
          {presets.map((preset, i) => (
            <button
              key={i}
              type="button"
              disabled={!picker.allowed(preset.value)}
              onClick={() => {
                picker.choose(preset.value);
                setActive(day(preset.value));
                setView('days');
              }}
              className="rounded-full border bg-muted px-[10px] py-[5px] text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
DatePickerPanel.displayName = 'DatePicker.Panel';

export interface DatePickerStripProps extends React.ComponentProps<'div'> {
  /** Extra classes for the week strip. */
  className?: string;
}
function DatePickerStrip({ className, ...props }: DatePickerStripProps) {
  const picker = usePicker('DatePicker.Strip');
  const selected = selectedOf(picker.value) ?? picker.today;
  const first = startOfWeek(selected, picker.weekStartsOn);
  const days = Array.from({ length: 7 }, (_, i) => addDays(first, i));
  const heads = weekdayHeads(days, picker.locale);
  const [near, setNear] = useState(4);
  return (
    <div
      data-slot="date-picker-strip"
      className={pickerVariants().strip({ className })}
      onPointerLeave={() => setNear(4)}
      {...props}
    >
      {days.map((date, i) => {
        const distance = Math.abs(i - near);
        const size = distance === 0 ? 50 : distance === 1 ? 44 : distance === 2 ? 40 : distance === 3 ? 36 : 34;
        const state = mark(date, picker);
        const style: CSSProperties = { width: size, height: size + 8, borderRadius: size / 2 };
        return (
          <button
            key={i}
            data-slot="date-picker-strip-day"
            type="button"
            disabled={!picker.allowed(date)}
            aria-label={formatDate(date, picker.locale)}
            aria-pressed={state.chosen}
            onPointerEnter={() => setNear(i)}
            onFocus={() => setNear(i)}
            onClick={() => picker.choose(date)}
            className={`flex shrink-0 flex-col items-center justify-center gap-px outline-none transition-[width,height,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 motion-reduce:transition-none ${state.chosen ? (picker.mode === 'range' ? 'bg-info text-primary-foreground' : 'bg-primary text-primary-foreground') : state.between ? 'bg-info/16 text-info' : date.getDay() === 0 || date.getDay() === 6 ? 'text-muted-foreground' : ''} ${state.today && !state.chosen ? 'ring-[1.5px] ring-info' : ''}`}
            style={style}
          >
            <span className="max-w-full truncate text-[10px] font-medium opacity-70">{heads[i]}</span>
            <span className="text-[13px] font-semibold">{date.getDate()}</span>
          </button>
        );
      })}
      <span aria-hidden="true" className="mx-[2px] h-6 w-px bg-border" />
      <DatePickerTrigger />
    </div>
  );
}
DatePickerStrip.displayName = 'DatePicker.Strip';

export const DatePicker = Object.assign(DatePickerRoot, {
  Field: DatePickerField,
  Trigger: DatePickerTrigger,
  Content: DatePickerContent,
  Sphere: DatePickerSphere,
  Fan: DatePickerFan,
  Panel: DatePickerPanel,
  Strip: DatePickerStrip,
});

export {
  DatePickerField,
  DatePickerTrigger,
  DatePickerContent,
  DatePickerSphere,
  DatePickerFan,
  DatePickerPanel,
  DatePickerStrip,
};
