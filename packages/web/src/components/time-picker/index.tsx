'use client';

/**
 * TimePicker — chooses a time of day, on two drums that turn on a ball.
 *
 * ```tsx
 * <TimePicker value={time} onValueChange={setTime}>
 *   <TimePicker.Field>
 *     <TimePicker.Trigger />
 *   </TimePicker.Field>
 *   <TimePicker.Content>
 *     <TimePicker.Sphere />
 *   </TimePicker.Content>
 * </TimePicker>
 * ```
 *
 * ## Two drums
 *
 * Hours and minutes are drums that curve only up and down, with the chosen
 * time large in a band across the middle. A wheel, a drag or the arrow keys
 * turn each one a value at a time, the minutes by `step`, and times that
 * cannot be chosen are passed over.
 *
 * ## Everything round it is on its curve
 *
 * The time can be typed in the pill bent round the top. Morning, afternoon,
 * evening and night are on the orbit, each jumping to a usual hour, and AM and
 * PM are on the lower left. Beneath, it says which day the time falls on and
 * how far away it is, so a time past midnight is not a surprise.
 *
 * ## Three ways to pick
 *
 * `Sphere` for the whole of it. `Fan` for slots at `step` on half a wheel,
 * rising out of a field, for booking. `Wheel` for snapping columns in a form.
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
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { tv } from 'tailwind-variants';
import {
  displayTime,
  follow,
  fromMinutes,
  minutesUntil,
  parseTime,
  partOfDay,
  relativeTime,
  stepTime,
  to12Hour,
  toMinutes,
  to24Hour,
  wrap,
} from './clock';

const RB = 116;
const C = 190;
const variants = tv({
  slots: {
    field:
      'flex h-12 w-full min-w-0 items-center gap-2 rounded-full border bg-popover ps-4 pe-1.5 text-sm text-popover-foreground shadow-[0_10px_24px_-12px_rgb(0_0_0/0.18)] focus-within:ring-2 focus-within:ring-ring/50',
    fieldInput: 'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground',
    trigger:
      'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-foreground outline-none transition-[scale] active:scale-90 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-4',
    positioner: 'z-50 outline-none',
    content:
      'origin-(--transform-origin) outline-none transition-[opacity,scale] duration-[380ms] ease-[cubic-bezier(0.23,1.1,0.32,1)] data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-75 data-ending-style:opacity-0 motion-reduce:transition-none',
    sphere: 'relative size-[380px] select-none text-foreground',
    ball: 'absolute left-[74px] top-[74px] size-[232px] rounded-full bg-background shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45)] dark:shadow-[0_24px_60px_-24px_rgb(0_0_0/0.9),inset_0_0_0_1px_var(--border)]',
    arcInput:
      'absolute left-[28px] top-[46px] z-10 h-[123px] w-[130px] cursor-text bg-transparent text-transparent caret-transparent outline-none',
    orbitButton:
      'absolute flex size-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none aria-pressed:border aria-pressed:bg-muted aria-pressed:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-[17px]',
    periodButton:
      'absolute flex h-[22px] w-[34px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[11.5px] text-muted-foreground outline-none aria-pressed:border aria-pressed:bg-muted aria-pressed:font-semibold aria-pressed:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
    fan: 'flex w-[300px] select-none flex-col items-center text-foreground',
    fanArch: 'relative h-[142px] w-[300px] touch-none overflow-hidden',
    fanField:
      'relative z-10 -mt-px flex h-12 w-[300px] items-center gap-2 rounded-full border bg-popover ps-4 pe-4 text-sm shadow-[0_10px_24px_-12px_rgb(0_0_0/0.18)]',
    wheel:
      'relative flex w-[240px] items-center justify-center gap-[10px] rounded-2xl border bg-popover px-[18px] py-[14px] text-foreground shadow-[0_16px_40px_-20px_rgb(0_0_0/0.25)]',
  },
});

interface TimeContext {
  value: string;
  hasValue: boolean;
  choose: (time: string) => boolean;
  step: number;
  hourCycle: 12 | 24;
  isAllowed: (time: string) => boolean;
  now: Date;
}
const Context = createContext<TimeContext | null>(null);
function useTime(part: string) {
  const value = useContext(Context);
  if (!value) throw new Error(`${part} must be used inside <TimePicker>.`);
  return value;
}

export interface TimePickerProps extends Omit<Popover.Root.Props, 'children'> {
  /** Chosen time in 24-hour HH:MM form. `null` means none. */
  value?: string | null;
  /** Initial time when the picker is uncontrolled. */
  defaultValue?: string | null;
  /** Called with each accepted HH:MM value. */
  onValueChange?: (value: string) => void;
  /** Minutes between minute drum rows and fan slots. Default `5`. */
  step?: number;
  /** The hour display, either 12 or 24. Default `12`. */
  hourCycle?: 12 | 24;
  /** Earliest selectable HH:MM time. */
  min?: string;
  /** Latest selectable HH:MM time. */
  max?: string;
  /** Returns true for a time that cannot be chosen. */
  isDisabled?: (time: string) => boolean;
  /** Clock used for the relative name. Default the current time. */
  now?: Date;
  /** Whether the content is open when controlled. */
  open?: boolean;
  /** Whether the content begins open when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the content opens or closes. */
  onOpenChange?: Popover.Root.Props['onOpenChange'];
  /** The picker parts. */
  children?: ReactNode;
}

/** Holds the chosen time and the popover. */
function TimePickerRoot({
  value: controlled,
  defaultValue,
  onValueChange,
  step = 5,
  hourCycle = 12,
  min,
  max,
  isDisabled,
  now,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  children,
  ...props
}: TimePickerProps) {
  const [ownValue, setOwnValue] = useState<string | null>(defaultValue ?? null);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const value = controlled === undefined ? ownValue : controlled;
  const open = controlledOpen === undefined ? ownOpen : controlledOpen;
  const clock = now ?? new Date();
  const current = value && toMinutes(value) !== null ? value : fromMinutes(clock.getHours() * 60 + clock.getMinutes());
  const isAllowed = useCallback(
    (time: string) => {
      const minutes = toMinutes(time);
      return (
        minutes !== null &&
        (toMinutes(min) === null || minutes >= toMinutes(min)!) &&
        (toMinutes(max) === null || minutes <= toMinutes(max)!) &&
        !isDisabled?.(time)
      );
    },
    [min, max, isDisabled],
  );
  const choose = useCallback(
    (time: string) => {
      if (!isAllowed(time)) return false;
      if (controlled === undefined) setOwnValue(time);
      onValueChange?.(time);
      return true;
    },
    [controlled, isAllowed, onValueChange],
  );
  return (
    <Context.Provider
      value={{
        value: current,
        hasValue: value !== null && value !== undefined,
        choose,
        step: Math.max(1, Math.min(60, Math.trunc(step) || 5)),
        hourCycle,
        isAllowed,
        now: clock,
      }}
    >
      <Popover.Root
        open={open}
        onOpenChange={(next, details) => {
          if (controlledOpen === undefined) setOwnOpen(next);
          onOpenChange?.(next, details);
        }}
        {...props}
      >
        {children}
      </Popover.Root>
    </Context.Provider>
  );
}
TimePickerRoot.displayName = 'TimePicker';

export interface TimePickerFieldProps extends Omit<ComponentProps<'input'>, 'children' | 'value' | 'defaultValue'> {
  /** A trigger at the end of the field. */
  children?: ReactNode;
}
/** Shows the time and accepts a typed time. */
function TimePickerField({
  className,
  children,
  placeholder = 'Pick a time',
  onBlur,
  onKeyDown,
  ...props
}: TimePickerFieldProps) {
  const picker = useTime('TimePicker.Field');
  const [text, setText] = useState<string | null>(null);
  return (
    <div data-slot="time-picker-field" className={variants().field({ className })}>
      <ClockIcon size={16} className="shrink-0 text-muted-foreground" />
      <input
        {...props}
        aria-label={props['aria-label'] ?? 'Time'}
        placeholder={placeholder}
        value={
          text ??
          (picker.hasValue
            ? displayTime(picker.value, picker.hourCycle).padStart(picker.hourCycle === 12 ? 8 : 5, '0')
            : '')
        }
        onChange={(event) => setText(event.target.value)}
        onBlur={(event) => {
          if (text !== null) {
            const parsed = parseTime(text);
            if (parsed) picker.choose(parsed);
            setText(null);
          }
          onBlur?.(event);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && text !== null) {
            const parsed = parseTime(text);
            if (parsed) picker.choose(parsed);
            setText(null);
          }
          onKeyDown?.(event);
        }}
        className={variants().fieldInput()}
      />
      {children}
    </div>
  );
}
TimePickerField.displayName = 'TimePicker.Field';

export interface TimePickerTriggerProps extends Popover.Trigger.Props {
  /** Additional classes for the button. */
  className?: string;
}
/** Opens the picker from the field. */
function TimePickerTrigger({ className, children, ...props }: TimePickerTriggerProps) {
  return (
    <Popover.Trigger
      data-slot="time-picker-trigger"
      aria-label={children ? undefined : 'Choose a time'}
      className={variants().trigger({ className })}
      {...props}
    >
      {children ?? (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M18 9.00C18 9.00 13.58 15 12 15C10.41 15 6 9 6 9"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
        </svg>
      )}
    </Popover.Trigger>
  );
}
TimePickerTrigger.displayName = 'TimePicker.Trigger';

export interface TimePickerContentProps extends Popover.Popup.Props {
  /** Which side of the trigger opens. Default `top`. */
  side?: Popover.Positioner.Props['side'];
  /** Alignment along that side. Default `end`. */
  align?: Popover.Positioner.Props['align'];
  /** Gap from the trigger, in pixels. Default `10`. */
  sideOffset?: number;
  /** Centre the content over the trigger. Default `false`. */
  over?: boolean;
  /** Where the popup is mounted. */
  container?: Popover.Portal.Props['container'];
  /** Additional classes for the popup. */
  className?: string;
}
/** The floating layer around the picker. */
function TimePickerContent({
  side = 'top',
  align = 'end',
  sideOffset = 10,
  over = false,
  container,
  className,
  ...props
}: TimePickerContentProps) {
  return (
    <Popover.Portal container={container}>
      <Popover.Positioner
        side={over ? 'bottom' : side}
        align={over ? 'center' : align}
        sideOffset={over ? ({ anchor, positioner }) => -(anchor.height + positioner.height) / 2 : sideOffset}
        collisionPadding={8}
        collisionAvoidance={over ? { side: 'none', align: 'none' } : undefined}
        className={variants().positioner()}
      >
        <Popover.Popup data-slot="time-picker-content" className={variants().content({ className })} {...props} />
      </Popover.Positioner>
    </Popover.Portal>
  );
}
TimePickerContent.displayName = 'TimePicker.Content';

function point(cx: number, cy: number, radius: number, degrees: number) {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(radians), y: cy + radius * Math.sin(radians) };
}
function arc(cx: number, cy: number, radius: number, from: number, to: number, bottom = false) {
  const a = point(cx, cy, radius, bottom ? to : from);
  const b = point(cx, cy, radius, bottom ? from : to);
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} A${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} ${bottom ? 0 : 1} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}
function drumPlace(offset: number) {
  const la = (offset * 30 * Math.PI) / 180;
  const cs = Math.max(0, Math.cos(la));
  const scale = 0.55 + 0.45 * cs;
  return { y: C + 100 * Math.sin(la), sx: scale, sy: scale * Math.sqrt(cs) };
}
function ClockIcon({ size, className }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 8V12L14 14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}
const ORBIT_ICONS = [
  <>
    <path d="M18.25 10.5H19.64C21.49 10.5 22.04 10.76 21.99 12.08C21.92 14.26 20.93 16.80 17 17.5" />
    <path d="M5.94 20.61C2.57 18.02 2.07 14.34 2.00 10.50C1.96 8.84 2.45 8.5 4.65 8.5H15.34C17.54 8.5 18.03 8.84 17.99 10.50C17.92 14.34 17.42 18.02 14.05 20.61C13.09 21.35 12.28 21.5 10.91 21.5H9.08C7.71 21.5 6.90 21.35 5.94 20.61Z" />
    <path d="M11.30 2.5C10.76 2.83 10.00 4 10.00 5.5M7.53 4C7.53 4 7 4.5 7 5.5M14.00 4C13.72 4.16 13.5 5 13.5 5.5" />
  </>,
  <>
    <path d="M17 12C17 14.76 14.76 17 12 17C9.23 17 7 14.76 7 12C7 9.23 9.23 7 12 7C14.76 7 17 9.23 17 12Z" />
    <path d="M12 2V3.5M12 20.5V22M19.07 19.07L18.01 18.01M5.98 5.98L4.92 4.92M22 12H20.5M3.5 12H2M19.07 4.92L18.01 5.98M5.98 18.01L4.92 19.07" />
  </>,
  <path
    key="moon"
    d="M21.5 14.07C20.30 14.71 18.93 15.08 17.47 15.08C12.74 15.08 8.91 11.25 8.91 6.52C8.91 5.06 9.28 3.69 9.92 2.5C5.66 3.49 2.5 7.31 2.5 11.87C2.5 17.18 6.81 21.5 12.12 21.5C16.68 21.5 20.50 18.33 21.5 14.07Z"
  />,
  <>
    <path d="M17.74 2.25L18.03 3.04C18.42 4.09 18.61 4.61 18.99 4.99C19.37 5.37 19.90 5.56 20.94 5.95L21.74 6.25L20.94 6.54C19.90 6.93 19.37 7.12 18.99 7.50C18.61 7.88 18.42 8.40 18.03 9.45L17.74 10.25L17.44 9.45C17.06 8.40 16.86 7.88 16.48 7.50C16.10 7.12 15.58 6.93 14.53 6.54L13.74 6.25L14.53 5.95C15.58 5.56 16.10 5.37 16.48 4.99C16.86 4.61 17.06 4.09 17.44 3.04L17.74 2.25Z" />
    <path d="M21.24 14.32C20.04 14.96 18.67 15.33 17.21 15.33C12.49 15.33 8.66 11.50 8.66 6.77C8.66 5.31 9.02 3.94 9.66 2.75C5.40 3.74 2.24 7.56 2.24 12.12C2.24 17.43 6.55 21.75 11.86 21.75C16.42 21.75 20.24 18.58 21.24 14.32Z" />
  </>,
];
const PARTS = ['morning', 'afternoon', 'evening', 'night'] as const;
const PART_TIMES = ['09:00', '14:00', '19:00', '22:00'];

/**
 * Listens to the wheel directly rather than through React, whose wheel
 * listener is passive, so turning a drum does not also scroll the page.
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

/** A spring offset that animates each accepted row change. */
function useRowSpring() {
  const [offset, setOffset] = useState(0);
  const state = useRef({ value: 0, velocity: 0, goal: 0 });
  const frame = useRef(0);
  const turn = useCallback((direction: number) => {
    if (typeof window === 'undefined') return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      state.current = { value: 0, velocity: 0, goal: 0 };
      setOffset(0);
      return;
    }
    state.current.value -= direction;
    state.current.goal = 0;
    setOffset(state.current.value);
    cancelAnimationFrame(frame.current);
    let last = performance.now();
    const tick = (time: number) => {
      const next = follow(state.current.value, state.current.velocity, 0, 260, Math.min((time - last) / 1000, 0.04));
      last = time;
      state.current.value = next.value;
      state.current.velocity = next.velocity;
      if (Math.abs(next.value) < 0.001 && Math.abs(next.velocity) < 0.01) {
        state.current.value = 0;
        setOffset(0);
        return;
      }
      setOffset(next.value);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, []);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { offset, turn };
}

function useDrum(kind: 'hour' | 'minute' | 'period') {
  const picker = useTime('TimePicker');
  const spring = useRowSpring();
  const drag = useRef<{ y: number; moved: number } | null>(null);
  const move = useCallback(
    (direction: number) => {
      if (!direction) return;
      if (kind === 'period') {
        const total = toMinutes(picker.value) ?? 0;
        const next = fromMinutes(total + direction * 720);
        if (picker.choose(next)) spring.turn(direction);
        return;
      }
      let next = picker.value;
      const attempts = kind === 'hour' ? 24 : Math.ceil(60 / picker.step);
      for (let i = 0; i < attempts; i++) {
        next = stepTime(next, kind, direction, picker.step);
        if (picker.isAllowed(next)) {
          picker.choose(next);
          spring.turn(direction);
          return;
        }
      }
    },
    [kind, picker, spring],
  );
  // A wheel moves a row for each notch, and a trackpad a row for each 40 pixels of travel.
  const wheelBy = useRef(0);
  const onWheel = (event: globalThis.WheelEvent) => {
    event.preventDefault();
    wheelBy.current += event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY;
    while (Math.abs(wheelBy.current) >= 40) {
      const direction = Math.sign(wheelBy.current);
      move(direction);
      wheelBy.current -= direction * 40;
    }
  };
  const onPointerDown = (event: PointerEvent<Element>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { y: event.clientY, moved: 0 };
  };
  const onPointerMove = (event: PointerEvent<Element>) => {
    if (!drag.current) return;
    drag.current.moved += event.clientY - drag.current.y;
    drag.current.y = event.clientY;
    while (Math.abs(drag.current.moved) >= 30) {
      const direction = drag.current.moved < 0 ? 1 : -1;
      move(direction);
      drag.current.moved += direction * 30;
    }
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  return { ...spring, move, onWheel, onPointerDown, onPointerMove, onPointerUp };
}

function Drum({
  kind,
  x,
  value,
  focusRef,
  onFocusSide,
}: {
  kind: 'hour' | 'minute';
  x: number;
  value: string;
  focusRef?: (node: SVGSVGElement | null) => void;
  onFocusSide: (direction: number) => void;
}) {
  const picker = useTime('TimePicker.Drum');
  const drum = useDrum(kind);
  const wheel = useWheel(drum.onWheel);
  const total = toMinutes(value) ?? 0;
  const hour = Math.floor(total / 60);
  const minute = total % 60;
  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      drum.move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      onFocusSide(event.key === 'ArrowRight' ? 1 : -1);
    }
  };
  return (
    <svg
      ref={(node) => {
        focusRef?.(node);
        wheel(node);
      }}
      x={x - 36}
      y={74}
      width="72"
      height="232"
      viewBox="0 0 72 232"
      role="spinbutton"
      aria-label={kind === 'hour' ? 'Hours' : 'Minutes'}
      aria-valuemin={kind === 'hour' ? 0 : 0}
      aria-valuemax={kind === 'hour' ? (picker.hourCycle === 12 ? 12 : 23) : 59}
      aria-valuenow={kind === 'hour' ? (picker.hourCycle === 12 ? to12Hour(hour).hour : hour) : minute}
      tabIndex={0}
      className="touch-none cursor-grab overflow-visible outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-info active:cursor-grabbing"
      onKeyDown={onKeyDown}
      onPointerDown={drum.onPointerDown}
      onPointerMove={drum.onPointerMove}
      onPointerUp={drum.onPointerUp}
      onPointerCancel={drum.onPointerUp}
    >
      {[-2, -1, 0, 1, 2].map((k) => {
        const place = drumPlace(k + drum.offset);
        const selected = k === 0;
        const size = selected ? 30 : 20;
        const text =
          kind === 'hour'
            ? String(picker.hourCycle === 12 ? to12Hour(wrap(hour + k, 24)).hour : wrap(hour + k, 24)).padStart(2, '0')
            : String(wrap(minute + k * picker.step, 60)).padStart(2, '0');
        return (
          <text
            key={k}
            x="36"
            y={size * 0.35}
            transform={`translate(0 ${place.y - 74}) translate(36 0) scale(${place.sx} ${place.sy}) translate(-36 0)`}
            textAnchor="middle"
            fill="currentColor"
            fontSize={size}
            fontWeight={selected ? 600 : 500}
            letterSpacing="-0.02em"
            opacity={selected ? 1 : Math.abs(k) === 1 ? 0.7 : 0.35}
          >
            {text}
          </text>
        );
      })}
    </svg>
  );
}

export interface TimePickerSphereProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Hint in the arc when the time is empty. */
  placeholder?: string;
}
/** Two drums inside a ball, with search and quick times around it. */
function TimePickerSphere({ className, placeholder = 'Type a time', ...props }: TimePickerSphereProps) {
  const picker = useTime('TimePicker.Sphere');
  const id = useId().replace(/:/g, '');
  const [typed, setTyped] = useState<string | null>(null);
  const hourRef = useRef<SVGSVGElement>(null);
  const minuteRef = useRef<SVGSVGElement>(null);
  const total = toMinutes(picker.value) ?? 0;
  const hour = Math.floor(total / 60);
  const active = PARTS.indexOf(partOfDay(hour));
  const dayOffset =
    minutesUntil(picker.value, picker.now) === 0
      ? 0
      : Math.floor(
          (picker.now.getHours() * 60 + picker.now.getMinutes() + minutesUntil(picker.value, picker.now)) / 1440,
        );
  const day = new Date(picker.now);
  day.setDate(day.getDate() + dayOffset);
  const name = `${new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(day)} ${partOfDay(hour)}  ·  ${relativeTime(picker.value, picker.now)}`;
  const commit = () => {
    if (typed !== null) {
      const parsed = parseTime(typed);
      if (parsed) picker.choose(parsed);
      setTyped(null);
    }
  };
  const pill = arc(C, C, RB + 28, -78, -14);
  const textPath = arc(C, C, RB + 23.5, -65, -10);
  const namePath = arc(C, C, RB + 24, 140, 220, true);
  return (
    <div data-slot="time-picker-sphere" className={variants().sphere({ className })} {...props}>
      <div className={variants().ball()} aria-hidden="true" />
      <svg width="380" height="380" viewBox="0 0 380 380" className="absolute inset-0 overflow-visible">
        <defs>
          <clipPath id={`${id}-clip`}>
            <circle cx="190" cy="190" r="114" />
          </clipPath>
          <path id={`${id}-pill`} d={textPath} />
          <path id={`${id}-name`} d={namePath} />
        </defs>
        <rect x="104" y="166" width="172" height="48" rx="16" fill="var(--muted)" stroke="var(--border)" />
        <g clipPath={`url(#${id}-clip)`}>
          <Drum
            kind="hour"
            x={152}
            value={picker.value}
            focusRef={(node) => {
              hourRef.current = node;
            }}
            onFocusSide={() => minuteRef.current?.focus()}
          />
          <Drum
            kind="minute"
            x={228}
            value={picker.value}
            focusRef={(node) => {
              minuteRef.current = node;
            }}
            onFocusSide={() => hourRef.current?.focus()}
          />
        </g>
        <text x="190" y="198" textAnchor="middle" fill="currentColor" fontSize="26" fontWeight="600">
          :
        </text>
        <path d={pill} fill="none" stroke="var(--border)" strokeWidth="35" strokeLinecap="round" />
        <path d={pill} fill="none" stroke="var(--popover)" strokeWidth="33" strokeLinecap="round" />
        <g transform="translate(46.3 135.6) rotate(-71 7.5 7.5)" color="var(--muted-foreground)">
          <ClockIcon size={15} />
        </g>
        <text fill="currentColor" fontSize="14" fontWeight="500">
          <textPath href={`#${id}-pill`}>{typed ?? displayTime(picker.value, picker.hourCycle).toLowerCase()}</textPath>
        </text>
        <text fill="var(--muted-foreground)" fontSize="13" fontWeight="500" textAnchor="middle">
          <textPath href={`#${id}-name`} startOffset="50%">
            {name}
          </textPath>
        </text>
      </svg>
      <input
        aria-label="Type a time"
        placeholder={placeholder}
        value={typed ?? ''}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          }
        }}
        className={variants().arcInput()}
      />
      {PARTS.map((part, index) => {
        const p = point(C, C, RB + 32, 48 + index * 28);
        return (
          <button
            key={part}
            type="button"
            aria-label={part}
            aria-pressed={active === index}
            className={variants().orbitButton()}
            style={{ left: p.x, top: p.y }}
            onClick={() => picker.choose(PART_TIMES[index]!)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {ORBIT_ICONS[index]}
            </svg>
          </button>
        );
      })}
      {picker.hourCycle === 12 &&
        (['AM', 'PM'] as const).map((period, index) => {
          const p = point(C, C, RB + 28, 258 - index * 17);
          return (
            <button
              key={period}
              type="button"
              aria-pressed={(hour < 12 ? 'AM' : 'PM') === period}
              className={variants().periodButton()}
              style={{ left: p.x, top: p.y }}
              onClick={() => picker.choose(fromMinutes(to24Hour(to12Hour(hour).hour, period) * 60 + (total % 60)))}
            >
              {period}
            </button>
          );
        })}
    </div>
  );
}
TimePickerSphere.displayName = 'TimePicker.Sphere';

export interface TimePickerFanProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Additional classes for the fan. */
  className?: string;
}
/** Nearby time slots on a half wheel above a compact field. */
function TimePickerFan({ className, ...props }: TimePickerFanProps) {
  const picker = useTime('TimePicker.Fan');
  const selected = toMinutes(picker.value) ?? 0;
  const [shift, setShift] = useState(0);
  const drag = useRef<number | null>(null);
  const base = selected - 3 * picker.step + shift * picker.step;
  const wheelBy = useRef(0);
  const wheel = useWheel((event) => {
    event.preventDefault();
    wheelBy.current += event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY;
    const rows = Math.trunc(wheelBy.current / 40);
    if (rows === 0) return;
    wheelBy.current -= rows * 40;
    setShift((old) => old + rows);
  });
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = event.clientX;
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current === null) return;
    const delta = event.clientX - drag.current;
    if (Math.abs(delta) >= 20) {
      setShift((old) => old - Math.sign(delta));
      drag.current = event.clientX;
    }
  };
  return (
    <div data-slot="time-picker-fan" className={variants().fan({ className })} {...props}>
      <div
        ref={wheel}
        className={variants().fanArch()}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        <div className="absolute left-[14px] top-[6px] size-[272px] rounded-full border bg-popover" />
        <div className="absolute left-[104px] top-[96px] size-[92px] rounded-full border bg-muted" />
        <svg
          width="300"
          height="142"
          viewBox="0 0 300 142"
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
        >
          <text x="150" y="126" fill="currentColor" textAnchor="middle" fontSize="12" fontWeight="600">
            {picker.step} min
          </text>
        </svg>
        {Array.from({ length: 8 }, (_, index) => {
          const time = fromMinutes(base + index * picker.step);
          const p = point(150, 142, 110, -77 + index * 22);
          const active = time === picker.value;
          const allowed = picker.isAllowed(time);
          return (
            <button
              key={index}
              type="button"
              aria-label={displayTime(time, picker.hourCycle)}
              aria-pressed={active}
              disabled={!allowed}
              onClick={() => {
                picker.choose(time);
                setShift(0);
              }}
              className="absolute z-10 flex h-6 w-[46px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[11.5px] outline-none aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground disabled:opacity-35 disabled:line-through focus-visible:ring-2 focus-visible:ring-ring"
              style={{ left: p.x, top: p.y }}
            >
              {time}
            </button>
          );
        })}
      </div>
      <div className={variants().fanField()}>
        <ClockIcon size={16} className="shrink-0 text-muted-foreground" />
        <span className="flex-1 tabular-nums">
          {new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(picker.now)},{' '}
          {picker.value}
        </span>
        <span className="text-xs text-muted-foreground">
          {
            new Intl.DateTimeFormat('en-GB', { timeZoneName: 'shortOffset' })
              .formatToParts(picker.now)
              .find((part) => part.type === 'timeZoneName')?.value
          }
        </span>
      </div>
    </div>
  );
}
TimePickerFan.displayName = 'TimePicker.Fan';

function WheelColumn({ kind }: { kind: 'hour' | 'minute' | 'period' }) {
  const picker = useTime('TimePicker.Wheel');
  const drum = useDrum(kind);
  const wheel = useWheel(drum.onWheel);
  const typed = useRef({ digits: '', at: 0 });
  const total = toMinutes(picker.value) ?? 0;
  const hour = Math.floor(total / 60);
  const labels = [-2, -1, 0, 1, 2].map((offset) =>
    kind === 'hour'
      ? String(picker.hourCycle === 12 ? to12Hour(wrap(hour + offset, 24)).hour : wrap(hour + offset, 24)).padStart(
          2,
          '0',
        )
      : kind === 'minute'
        ? String(wrap((total % 60) + offset * picker.step, 60)).padStart(2, '0')
        : offset === 0
          ? hour < 12
            ? 'AM'
            : 'PM'
          : offset === 1
            ? hour < 12
              ? 'PM'
              : 'AM'
            : '',
  );
  return (
    <div
      role="spinbutton"
      aria-label={kind === 'period' ? 'AM or PM' : kind === 'hour' ? 'Hours' : 'Minutes'}
      aria-valuenow={kind === 'hour' ? hour : kind === 'minute' ? total % 60 : hour < 12 ? 0 : 1}
      ref={wheel}
      tabIndex={0}
      onPointerDown={drum.onPointerDown}
      onPointerMove={drum.onPointerMove}
      onPointerUp={drum.onPointerUp}
      onPointerCancel={drum.onPointerUp}
      onKeyDown={(event) => {
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          drum.move(event.key === 'ArrowDown' ? 1 : -1);
        } else if (kind === 'period' && /^[ap]$/i.test(event.key)) {
          picker.choose(
            fromMinutes(
              to24Hour(to12Hour(hour).hour, event.key.toLowerCase() === 'a' ? 'AM' : 'PM') * 60 + (total % 60),
            ),
          );
        } else if (kind !== 'period' && /^\d$/.test(event.key)) {
          const current = performance.now();
          typed.current.digits =
            current - typed.current.at > 800 ? event.key : (typed.current.digits + event.key).slice(-2);
          typed.current.at = current;
          const number = Number(typed.current.digits);
          if (
            kind === 'hour' &&
            number <= (picker.hourCycle === 12 ? 12 : 23) &&
            (picker.hourCycle === 24 || number > 0)
          ) {
            picker.choose(
              fromMinutes(
                (picker.hourCycle === 12 ? to24Hour(number, hour < 12 ? 'AM' : 'PM') : number) * 60 + (total % 60),
              ),
            );
          }
          if (kind === 'minute' && number < 60) picker.choose(fromMinutes(hour * 60 + number));
        }
      }}
      className="relative z-10 flex touch-none cursor-grab flex-col items-center gap-[2px] outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-info active:cursor-grabbing"
    >
      {labels.map((label, index) => (
        <span
          key={index}
          className="flex items-center justify-center tabular-nums tracking-[-0.02em] leading-[1.25]"
          style={{
            fontSize: index === 2 ? (kind === 'period' ? 14 : 30) : 16,
            fontWeight: index === 2 ? 600 : 500,
            opacity: index === 2 ? 1 : 0.32 - Math.abs(index - 2) * 0.08,
            transform: `translateY(${drum.offset * 24}px)`,
          }}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

export interface TimePickerWheelProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Additional classes for the wheel card. */
  className?: string;
}
/** Snapping hour, minute and period columns in a card. */
function TimePickerWheel({ className, ...props }: TimePickerWheelProps) {
  const picker = useTime('TimePicker.Wheel');
  return (
    <div data-slot="time-picker-wheel" className={variants().wheel({ className })} {...props}>
      <div className="absolute inset-x-3 top-1/2 h-11 -translate-y-1/2 rounded-xl border bg-muted" />
      <div className="relative flex items-center gap-2">
        <WheelColumn kind="hour" />
        <span className="relative -mt-1 text-[26px] font-semibold">:</span>
        <WheelColumn kind="minute" />
        {picker.hourCycle === 12 && <WheelColumn kind="period" />}
      </div>
    </div>
  );
}
TimePickerWheel.displayName = 'TimePicker.Wheel';

export const TimePicker = Object.assign(TimePickerRoot, {
  Field: TimePickerField,
  Trigger: TimePickerTrigger,
  Content: TimePickerContent,
  Sphere: TimePickerSphere,
  Fan: TimePickerFan,
  Wheel: TimePickerWheel,
});
export { TimePickerField, TimePickerTrigger, TimePickerContent, TimePickerSphere, TimePickerFan, TimePickerWheel };
