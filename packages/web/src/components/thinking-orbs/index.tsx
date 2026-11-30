'use client';

/**
 * ThinkingOrbs — a swarm of dots that takes a different shape for each thing
 * an agent is doing.
 *
 * ```tsx
 * <ThinkingOrbs state="searching">
 *   <ThinkingOrbs.Label>Searching the docs</ThinkingOrbs.Label>
 * </ThinkingOrbs>
 * ```
 *
 * ## One swarm, many bodies
 *
 * A spinner says that something is busy. The orb says what with: a globe with
 * a beam going round it for a search, lines on a drum for reading, two strands
 * for writing, a cube turning its slices for working something out. The dots
 * are the same ones throughout. When the state changes they pour from one
 * body into the next, so a change reads as the same agent moving on, and
 * never as one picture swapped for another.
 *
 * ## Colour is the outcome
 *
 * It draws in the colour of the text around it. Only the states that ask
 * something of the reader are coloured: `done` in the success role, `error`
 * in the destructive one and `waiting` in the warning one. `tone` colours it
 * throughout, or keeps it plain.
 *
 * ## Finishes
 *
 * `dots` draws each point. `links` joins the ones that are near each other.
 * `halftone` prints the body through a fixed screen, so it is the screen's
 * dots that swell and shrink as the body moves behind them. `trails` draws the
 * way each point has come, so the body is made of strokes. `glyphs` types it
 * out, a character to a cell, heavier where there is more of it.
 *
 * ## What it costs
 *
 * One canvas an orb, all drawn from one clock. An orb that is off the screen
 * is not drawn. With reduced motion asked for, an orb holds a still of its
 * state and changes at once.
 */
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import type { ElementType as RenderElementType } from 'react';
import { tv } from 'tailwind-variants';
import { STRIDE, Swarm, arcBetween, hash, pointsFor, type OrbState } from './orbs';

/** Draws a part as another element, or composes it with a component: `render={<a href="/" />}`. */
type RenderProp<Tag extends RenderElementType> = { render?: useRender.ComponentProps<Tag>['render'] };

export type ThinkingOrbsState = OrbState;
export type ThinkingOrbsFinish = 'dots' | 'links' | 'halftone' | 'trails' | 'glyphs';
export type ThinkingOrbsTone = 'auto' | 'current' | 'info' | 'success' | 'warning' | 'destructive';

const orbsVariants = tv({
  slots: {
    root: 'inline-flex min-w-0 items-center gap-2.5 align-middle text-foreground',
    canvas: 'block shrink-0',
    label: 'relative grid min-w-0 overflow-hidden text-sm leading-6',
    line: [
      'col-start-1 row-start-1 truncate transition-[translate,opacity] duration-[420ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
    ],
    shimmer: [
      'bg-[linear-gradient(90deg,var(--muted-foreground)_0%,var(--muted-foreground)_40%,var(--foreground)_50%,var(--muted-foreground)_60%,var(--muted-foreground)_100%)] bg-[length:250%_100%] bg-clip-text text-transparent',
      'animate-[panelui-orbs-sweep_2.2s_linear_infinite] motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-muted-foreground',
    ],
    relay: 'relative flex w-full max-w-full items-start justify-between',
    relayCanvas: 'pointer-events-none absolute inset-x-0 top-0 block w-full',
    agent: 'relative flex min-w-0 flex-1 flex-col items-center gap-1 text-center',
    agentName:
      'max-w-full truncate text-sm font-medium text-muted-foreground transition-colors duration-500 data-active:text-foreground',
    agentNote: 'line-clamp-2 max-w-full px-1 text-xs text-balance text-muted-foreground',
  },
});

const KEYFRAMES = '@keyframes panelui-orbs-sweep{from{background-position:100% 0}to{background-position:-150% 0}}';

const TONE_OF_STATE: Partial<Record<OrbState, string>> = {
  done: 'var(--success)',
  error: 'var(--destructive)',
  waiting: 'var(--warning)',
};

const toneColour = (tone: ThinkingOrbsTone, state: OrbState) =>
  tone === 'current' ? 'currentColor' : tone === 'auto' ? (TONE_OF_STATE[state] ?? 'currentColor') : `var(--${tone})`;

const NAMES: Record<OrbState, string> = {
  idle: 'Ready',
  thinking: 'Thinking',
  searching: 'Searching',
  reading: 'Reading',
  writing: 'Writing',
  solving: 'Working it out',
  listening: 'Listening',
  waiting: 'Waiting for you',
  done: 'Done',
  error: 'Something went wrong',
};

/* -------------------------------------------------------------------------- */
/* The clock                                                                  */
/* -------------------------------------------------------------------------- */

type Tick = (seconds: number) => void;

const ticks = new Set<Tick>();
let frame = 0;

function run(milliseconds: number) {
  frame = requestAnimationFrame(run);
  for (const tick of ticks) tick(milliseconds / 1000);
}

/** Every orb on the page is drawn from one animation frame. */
function join(tick: Tick) {
  ticks.add(tick);
  if (ticks.size === 1) frame = requestAnimationFrame(run);
  return () => {
    ticks.delete(tick);
    if (ticks.size === 0) cancelAnimationFrame(frame);
  };
}

/** Draws on every frame the canvas is on screen, or once a change when motion is unwanted. */
function useClock(canvas: { current: HTMLCanvasElement | null }, draw: Tick, changed: unknown) {
  const latest = useRef(draw);
  latest.current = draw;
  const [still, setStill] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const read = () => setStill(query.matches);
    read();
    query.addEventListener('change', read);
    return () => query.removeEventListener('change', read);
  }, []);
  useEffect(() => {
    const node = canvas.current;
    if (!node || still) return;
    let leave: (() => void) | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      leave?.();
      leave = entry?.isIntersecting ? join((seconds) => latest.current(seconds)) : undefined;
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      leave?.();
    };
  }, [canvas, still]);
  useEffect(() => {
    if (!still) return;
    latest.current(performance.now() / 1000);
    // Held still, it follows the theme when that changes.
    const observer = new MutationObserver(() => latest.current(performance.now() / 1000));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
    return () => observer.disconnect();
  }, [still, changed]);
  return still;
}

/** Sizes a canvas for the screen it is on, and hands back a context in CSS pixels. */
function contextOf(node: HTMLCanvasElement, width: number, height: number) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(width * ratio);
  const h = Math.round(height * ratio);
  if (node.width !== w || node.height !== h) {
    node.width = w;
    node.height = h;
  }
  const context = node.getContext('2d');
  if (!context) return null;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  return context;
}

/* -------------------------------------------------------------------------- */
/* Drawing                                                                    */
/* -------------------------------------------------------------------------- */

interface Paint {
  context: CanvasRenderingContext2D;
  points: Float32Array;
  count: number;
  /** The orb's middle and reach, in CSS pixels. */
  cx: number;
  cy: number;
  reach: number;
  size: number;
  finish: ThinkingOrbsFinish;
  colour: string;
  /** Multiplies every dot's ink: 1 for an orb in use. */
  strength?: number;
  /** Where each point has been, for `trails`. */
  past?: Trail;
  /** Where the pointer is from the orb's middle, and how far it has come in, 0 to 1. */
  lean?: { x: number; y: number; by: number };
}

const screen = new Float32Array(48 * 48);

/** How many places back a trail runs, and how far apart in time they were taken. */
const TAIL = 12;
const TAIL_EVERY = 1 / 26;

/** Where every point of a swarm was, the last few times it was looked at. */
interface Trail {
  places: Float32Array;
  /** The slot the newest is in, and how many have been filled. */
  newest: number;
  filled: number;
  at: number;
}

const makeTrail = (count: number): Trail => ({
  places: new Float32Array(count * 3 * TAIL),
  newest: 0,
  filled: 0,
  at: -1,
});

/** Notes where the points are now, if it is time to. */
function remember(trail: Trail, points: Float32Array, count: number, now: number) {
  if (now - trail.at < TAIL_EVERY && trail.filled > 0) return;
  trail.at = now;
  trail.newest = (trail.newest + 1) % TAIL;
  trail.filled = Math.min(TAIL, trail.filled + 1);
  const base = trail.newest * count * 3;
  for (let index = 0; index < count; index += 1) {
    trail.places[base + index * 3] = points[index * STRIDE]!;
    trail.places[base + index * 3 + 1] = points[index * STRIDE + 1]!;
    trail.places[base + index * 3 + 2] = points[index * STRIDE + 2]!;
  }
}

/** From least to most. The ones in the middle are of about even weight, so a surface does not flicker. */
const GLYPHS = ['\u00b7', ':', '+', '=', 'x', '*', '%', '#', '@'];

function paint({ context, points, count, cx, cy, reach, size, finish, colour, strength = 1, lean, past }: Paint) {
  context.fillStyle = colour;
  context.strokeStyle = colour;
  const radius = 0.42 + size * 0.0112;
  // A small orb has few dots and no room for faint ones, so its ink is lifted.
  const lift = size >= 48 ? 1 : 0.62 + (Math.max(16, size) - 16) * (0.38 / 32);

  const px = (index: number) => {
    const at = index * STRIDE;
    const z = points[at + 2]!;
    const near = 1 / (1 - z * 0.16);
    let x = points[at]! * reach * near;
    let y = points[at + 1]! * reach * near;
    if (lean && lean.by > 0.01) {
      const dx = x - lean.x;
      const dy = y - lean.y;
      const distance = Math.hypot(dx, dy) || 1;
      const push = Math.exp(-((distance / (reach * 0.42)) ** 2)) * reach * 0.24 * lean.by;
      x += (dx / distance) * push;
      y += (dy / distance) * push;
    }
    return { x, y, z, ink: points[at + 3]! ** lift, size: points[at + 4]! };
  };
  const depthOf = (z: number) => Math.min(1, Math.max(0, (z + 1) / 2));

  if (finish === 'halftone' || finish === 'glyphs') {
    const typed = finish === 'glyphs';
    // The body is poured into the cells of a screen that does not move.
    const cells = typed
      ? Math.min(34, Math.max(7, Math.round(5 + size / 7.6)))
      : Math.min(48, Math.max(9, Math.round(7 + size / 5.2)));
    const span = reach * 2.3;
    const cell = span / cells;
    screen.fill(0);
    const each = (cells * cells) / (count * 0.95);
    for (let index = 0; index < count; index += 1) {
      const p = px(index);
      const gx = (p.x + span / 2) / cell - 0.5;
      const gy = (p.y + span / 2) / cell - 0.5;
      const ix = Math.floor(gx);
      const iy = Math.floor(gy);
      const value = p.ink * (0.15 + 0.85 * depthOf(p.z)) * p.size * Math.max(0.9, each * 0.8);
      for (let oy = 0; oy < 2; oy += 1) {
        for (let ox = 0; ox < 2; ox += 1) {
          const x = ix + ox;
          const y = iy + oy;
          if (x < 0 || y < 0 || x >= cells || y >= cells) continue;
          const share = (ox ? gx - ix : 1 - gx + ix) * (oy ? gy - iy : 1 - gy + iy);
          screen[y * cells + x]! += value * share;
        }
      }
    }
    if (typed) {
      context.font = `600 ${cell * 1.18}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      for (let y = 0; y < cells; y += 1) {
        for (let x = 0; x < cells; x += 1) {
          const value = screen[y * cells + x]!;
          if (value < 0.06) continue;
          const weight = Math.min(1, value);
          const glyph = GLYPHS[Math.min(GLYPHS.length - 1, Math.floor(weight * GLYPHS.length))]!;
          context.globalAlpha = strength * (0.28 + 0.72 * weight);
          context.fillText(glyph, cx - span / 2 + (x + 0.5) * cell, cy - span / 2 + (y + 0.5) * cell);
        }
      }
      context.globalAlpha = 1;
      return;
    }
    context.globalAlpha = strength;
    context.beginPath();
    for (let y = 0; y < cells; y += 1) {
      for (let x = 0; x < cells; x += 1) {
        const value = screen[y * cells + x]!;
        if (value < 0.05) continue;
        const r = cell * 0.56 * Math.sqrt(Math.min(1, value));
        // Every other row is set over by half a cell, as a printer's screen is.
        const dx = cx - span / 2 + (x + 0.5 + (y % 2 ? 0.25 : -0.25)) * cell;
        const dy = cy - span / 2 + (y + 0.5) * cell;
        context.moveTo(dx + r, dy);
        context.arc(dx, dy, r, 0, Math.PI * 2);
      }
    }
    context.fill();
    context.globalAlpha = 1;
    return;
  }

  if (finish === 'trails' && past && past.filled > 1) {
    context.lineCap = 'round';
    for (let index = 0; index < count; index += 1) {
      const ink = points[index * STRIDE + 3]! ** lift;
      if (ink < 0.05) continue;
      const depth = depthOf(points[index * STRIDE + 2]!);
      let x0 = 0;
      let y0 = 0;
      for (let back = 0; back < past.filled; back += 1) {
        const at = ((past.newest - back + TAIL) % TAIL) * count * 3 + index * 3;
        const z = past.places[at + 2]!;
        const near = 1 / (1 - z * 0.16);
        const x = cx + past.places[at]! * reach * near;
        const y = cy + past.places[at + 1]! * reach * near;
        if (back > 0) {
          const fade = 1 - back / TAIL;
          context.globalAlpha = strength * Math.min(1, ink * (0.2 + 0.8 * depth)) * fade * 0.7;
          context.lineWidth = radius * 1.5 * (0.35 + 0.65 * fade) * points[index * STRIDE + 4]!;
          context.beginPath();
          context.moveTo(x0, y0);
          context.lineTo(x, y);
          context.stroke();
        }
        x0 = x;
        y0 = y;
      }
    }
  }

  if (finish === 'links') {
    const limit = reach * 0.3;
    context.lineWidth = Math.max(0.5, size * 0.006);
    const shown = [];
    for (let index = 0; index < count; index += 1) shown.push(px(index));
    for (let a = 0; a < shown.length; a += 1) {
      const p = shown[a]!;
      if (p.ink < 0.06) continue;
      for (let b = a + 1; b < shown.length; b += 1) {
        const q = shown[b]!;
        if (q.ink < 0.06) continue;
        const dx = p.x - q.x;
        if (dx > limit || dx < -limit) continue;
        const dy = p.y - q.y;
        if (dy > limit || dy < -limit) continue;
        const dz = (p.z - q.z) * reach;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (distance > limit) continue;
        context.globalAlpha =
          strength * (1 - distance / limit) * 0.75 * (p.ink + q.ink) * 0.5 * (0.2 + 0.8 * depthOf((p.z + q.z) / 2));
        context.beginPath();
        context.moveTo(cx + p.x, cy + p.y);
        context.lineTo(cx + q.x, cy + q.y);
        context.stroke();
      }
    }
  }

  for (let index = 0; index < count; index += 1) {
    const p = px(index);
    if (p.ink < 0.02) continue;
    const depth = depthOf(p.z);
    const r = radius * (0.6 + 0.6 * depth) * p.size * (finish === 'links' ? 0.8 : finish === 'trails' ? 0.72 : 1);
    context.globalAlpha = strength * Math.min(1, p.ink * (0.22 + 0.9 * depth));
    context.beginPath();
    context.arc(cx + p.x, cy + p.y, r, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

/** How long into a state a still of it is taken, so `done` has drawn its tick and a search has a beam. */
const STILL_AT = 1.45;

/* -------------------------------------------------------------------------- */
/* Root                                                                       */
/* -------------------------------------------------------------------------- */

interface OrbsContextValue {
  state: OrbState;
}

const OrbsContext = createContext<OrbsContextValue | null>(null);

export interface ThinkingOrbsProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** What is being done, which is the shape the swarm takes. Default `thinking`. */
  state?: ThinkingOrbsState;
  /** The orb's width and height in pixels, from 16 up. Default `40`. */
  size?: number;
  /**
   * `dots`, `links` between the near ones, `halftone`, printed through a screen, `trails`, which draw
   * the way each has come, or `glyphs`, typed out in characters. Default `dots`.
   */
  finish?: ThinkingOrbsFinish;
  /**
   * Its colour. `auto` is the text colour, with `done`, `error` and `waiting` in their own roles;
   * `current` is the text colour throughout; the others are that role throughout. Default `auto`.
   */
  tone?: ThinkingOrbsTone;
  /** How loud, from 0 to 1, for `listening`. Pass a ref to change it on every frame without rendering. Default `0.5`. */
  level?: number | { current: number };
  /** How fast it moves: `2` is twice as fast. Default `1`. */
  speed?: number;
  /** How many dots it is made of. Worked out from `size` when left out. */
  count?: number;
  /** Whether the dots lean away from the pointer. Default `true` from 40 pixels up. */
  interactive?: boolean;
  /** What a screen reader says when there is no `ThinkingOrbs.Label`. Default the state's name: "Searching". */
  label?: string;
  /** A `ThinkingOrbs.Label`, to say it in words beside the orb. */
  children?: ReactNode;
}

/** The orb, and the line beside it when there is one. */
function ThinkingOrbsRoot({
  state = 'thinking',
  size = 40,
  finish = 'dots',
  tone = 'auto',
  level = 0.5,
  speed = 1,
  count: countProp,
  interactive = size >= 40,
  label,
  className,
  children,
  render,
  ...props
}: ThinkingOrbsProps & RenderProp<'span'>) {
  const slots = orbsVariants();
  const canvas = useRef<HTMLCanvasElement>(null);
  const natural = Math.max(8, countProp ?? pointsFor(size));
  // Links are drawn between pairs, so their number is what the cost grows with.
  // A trail is worth several dots, so fewer are needed to fill the body.
  const count =
    finish === 'links'
      ? Math.min(natural, 190)
      : finish === 'trails'
        ? Math.max(24, Math.round(natural * 0.6))
        : natural;
  const swarm = useRef<Swarm | null>(null);
  const trail = useRef<Trail | null>(null);
  const clock = useRef({ last: 0, time: 0 });
  const lean = useRef({ x: 0, y: 0, by: 0, inside: false });

  const draw = (seconds: number) => {
    const node = canvas.current;
    if (!node) return;
    const since = clock.current.last ? Math.min(0.1, seconds - clock.current.last) : 0;
    clock.current.last = seconds;
    clock.current.time += since * speed;
    const now = still ? seconds : clock.current.time;

    if (!swarm.current || swarm.current.count !== count)
      swarm.current = new Swarm(count, state, still ? now - STILL_AT : now);
    if (still) swarm.current.set(state, now - STILL_AT, true);
    else swarm.current.set(state, now);

    const context = contextOf(node, size, size);
    if (!context) return;
    const from = lean.current;
    from.by += ((from.inside ? 1 : 0) - from.by) * Math.min(1, since * 9);
    const loud = typeof level === 'number' ? level : level.current;
    const points = swarm.current.step(now, Math.min(1, Math.max(0, loud)));
    if (finish === 'trails') {
      if (!trail.current || trail.current.places.length !== count * 3 * TAIL) trail.current = makeTrail(count);
      remember(trail.current, points, count, now);
    }
    paint({
      context,
      points,
      past: finish === 'trails' ? (trail.current ?? undefined) : undefined,
      count,
      cx: size / 2,
      cy: size / 2,
      // Room for the nearest dots, which perspective sets further out.
      reach: size * 0.43,
      size,
      finish,
      colour: getComputedStyle(node).color,
      lean: interactive && !still ? from : undefined,
    });
  };
  const still = useClock(canvas, (seconds) => draw(seconds), `${state}${size}${finish}${tone}${count}`);

  const spoken = label ?? NAMES[state];
  return (
    <OrbsContext.Provider value={useMemo(() => ({ state }), [state])}>
      {useRender({
        defaultTagName: 'span',
        render,
        props: mergeProps(
          {
            role: 'status',
            'data-slot': 'thinking-orbs',
            'data-state': state,
            className: slots.root({ className }),
            children: (
              <>
                <canvas
                  ref={canvas}
                  aria-hidden="true"
                  data-slot="thinking-orbs-canvas"
                  className={slots.canvas()}
                  style={{ width: size, height: size, color: toneColour(tone, state), transition: 'color 600ms ease' }}
                  onPointerMove={(event) => {
                    const box = event.currentTarget.getBoundingClientRect();
                    lean.current.x = event.clientX - box.left - box.width / 2;
                    lean.current.y = event.clientY - box.top - box.height / 2;
                    lean.current.inside = true;
                  }}
                  onPointerLeave={() => {
                    lean.current.inside = false;
                  }}
                />
                {children ?? <span className="sr-only">{spoken}</span>}
              </>
            ),
          },
          props
        ),
      })}
    </OrbsContext.Provider>
  );
}
ThinkingOrbsRoot.displayName = 'ThinkingOrbs';

/* -------------------------------------------------------------------------- */
/* Label                                                                      */
/* -------------------------------------------------------------------------- */

const RESTING: ReadonlySet<OrbState> = new Set(['idle', 'waiting', 'done', 'error']);

export interface ThinkingOrbsLabelProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** What is being done, in words. Default the state's name. A new line rolls in as the old one rolls out. */
  children?: string;
  /** Whether a highlight sweeps along it. Default on while something is being worked on. */
  shimmer?: boolean;
}

/** The line beside the orb. It rolls to its new words as they change. */
function ThinkingOrbsLabel({
  children,
  shimmer,
  className,
  render,
  ...props
}: ThinkingOrbsLabelProps & RenderProp<'span'>) {
  const orbs = useContext(OrbsContext);
  if (!orbs) throw new Error('ThinkingOrbs.Label must be used inside <ThinkingOrbs>.');
  const slots = orbsVariants();
  const text = children ?? NAMES[orbs.state];
  const [lines, setLines] = useState({ now: text, before: '' });
  const [turning, setTurning] = useState(false);
  const shown = useRef(text);
  useEffect(() => {
    if (text === shown.current) return;
    setLines({ now: text, before: shown.current });
    shown.current = text;
    setTurning(true);
    // Two frames, so the incoming line is laid out below before it is asked to rise.
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setTurning(false));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [text]);

  const sweep = shimmer ?? !RESTING.has(orbs.state);
  return useRender({
    defaultTagName: 'span',
    render,
    props: mergeProps(
      {
        'data-slot': 'thinking-orbs-label',
        className: slots.label({ className }),
        children: (
          <>
            <style href="panelui-thinking-orbs" precedence="default">
              {KEYFRAMES}
            </style>
            {lines.before ? (
              <span
                key={`out-${lines.before}`}
                aria-hidden="true"
                className={slots.line({
                  className: ['text-muted-foreground', turning ? '' : '-translate-y-full opacity-0'],
                })}
              >
                {lines.before}
              </span>
            ) : null}
            <span
              key={`in-${lines.now}`}
              className={slots.line({
                className: [
                  sweep ? slots.shimmer() : 'text-foreground',
                  turning && 'translate-y-full opacity-0 transition-none',
                ],
              })}
            >
              {lines.now}
            </span>
          </>
        ),
      },
      props
    ),
  });
}
ThinkingOrbsLabel.displayName = 'ThinkingOrbs.Label';

/* -------------------------------------------------------------------------- */
/* Relay                                                                      */
/* -------------------------------------------------------------------------- */

export interface ThinkingOrbsAgent {
  /** The agent's id, which `value` names. */
  value: string;
  /** Its name, under its orb. */
  label: string;
  /** What it is doing, or did, under its name. */
  note?: ReactNode;
  /** The shape it takes while it has the work. Default `thinking`. */
  state?: ThinkingOrbsState;
  /** The shape it takes while it does not. Default `idle`. */
  rest?: ThinkingOrbsState;
}

export interface ThinkingOrbsRelayProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The agents, in the order they stand. */
  agents: readonly ThinkingOrbsAgent[];
  /** The `value` of the one that has the work. Change it and the work streams across. */
  value: string;
  /** Each orb's width and height in pixels, or less where the row has no room for it. Default `64`. */
  size?: number;
  /** How the orbs are drawn. `trails` is drawn as `dots` here. Default `dots`. */
  finish?: ThinkingOrbsFinish;
  /** What a screen reader calls the row. Default "Agents". */
  label?: string;
}

const MESSENGERS = 46;
/** How long the work takes to cross, in seconds. */
const CROSSING = 1.15;

/**
 * Several agents' orbs in a row, one of them at work. When the work passes to
 * another, dots leave the first orb, cross in an arc and join the second.
 */
function ThinkingOrbsRelay({
  agents,
  value,
  size: most = 64,
  finish = 'dots',
  label = 'Agents',
  className,
  ...props
}: ThinkingOrbsRelayProps) {
  const slots = orbsVariants();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const swarms = useRef(new Map<string, Swarm>());
  const presence = useRef(new Map<string, number>());
  const hand = useRef({ value, from: null as string | null, at: 0 });
  const clock = useRef({ last: 0 });
  const [width, setWidth] = useState(0);
  const size = width > 0 ? Math.min(most, Math.round((width / Math.max(1, agents.length)) * 0.9)) : most;
  // Room above the orbs for the arc.
  const height = size * 1.5;
  const count = pointsFor(size);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const still = useClock(
    canvas,
    (seconds) => {
      const node = canvas.current;
      if (!node || width === 0) return;
      const since = clock.current.last ? Math.min(0.1, seconds - clock.current.last) : 0;
      clock.current.last = seconds;
      if (hand.current.value !== value) hand.current = { value, from: hand.current.value, at: seconds };
      const context = contextOf(node, width, height);
      if (!context) return;
      const colour = getComputedStyle(node).color;
      const reach = size * 0.43;
      const cell = width / agents.length;
      const cy = height - size / 2;
      const rtl = getComputedStyle(node).direction === 'rtl';
      const middle = (index: number) => cell * ((rtl ? agents.length - 1 - index : index) + 0.5);

      agents.forEach((agent, index) => {
        const active = agent.value === value;
        // The one receiving stays at rest until the first of the work reaches it.
        const held = active && !still && hand.current.from !== null && seconds - hand.current.at < CROSSING * 0.55;
        const state = active && !held ? (agent.state ?? 'thinking') : (agent.rest ?? 'idle');
        let swarm = swarms.current.get(agent.value);
        if (!swarm || swarm.count !== count) {
          swarm = new Swarm(count, state, still ? seconds - STILL_AT : seconds);
          swarms.current.set(agent.value, swarm);
        }
        swarm.set(state, still ? seconds - STILL_AT : seconds, still);
        const goal = active && !held ? 1 : 0;
        const was = presence.current.get(agent.value) ?? goal;
        const now = still ? goal : was + (goal - was) * Math.min(1, since * 4.5);
        presence.current.set(agent.value, now);
        paint({
          context,
          points: swarm.step(seconds),
          count,
          cx: middle(index),
          cy,
          reach: reach * (0.74 + 0.26 * now),
          size: size * (0.82 + 0.18 * now),
          finish,
          colour,
          strength: 0.42 + 0.58 * now,
        });
      });

      const passed = (seconds - hand.current.at) / CROSSING;
      const from = agents.findIndex((agent) => agent.value === hand.current.from);
      const to = agents.findIndex((agent) => agent.value === value);
      if (still || from < 0 || to < 0 || passed >= 1) return;
      const ax = middle(from);
      const bx = middle(to);
      const rise = Math.min(height - size * 0.62, Math.abs(bx - ax) * 0.28);
      context.fillStyle = colour;
      for (let index = 0; index < MESSENGERS; index += 1) {
        const wait = (index / MESSENGERS) * 0.42;
        const u = (passed - wait) / (1 - 0.42);
        if (u <= 0 || u >= 1) continue;
        const e = u * u * (3 - 2 * u);
        const spread = (hash(index) - 0.5) * reach * 0.9;
        const p = arcBetween(ax, cy, bx, cy, rise + spread * 0.4, e);
        const thin = Math.sin(e * Math.PI);
        context.globalAlpha = Math.min(1, thin * 2) * 0.9;
        context.beginPath();
        context.arc(
          p.x + spread * (1 - thin * 0.75),
          p.y + (hash(index + 19) - 0.5) * reach * (1 - thin * 0.8),
          (0.5 + size * 0.0115) * (0.75 + hash(index + 5) * 0.6),
          0,
          Math.PI * 2
        );
        context.fill();
      }
      context.globalAlpha = 1;
    },
    `${value}${width}${size}${finish}`
  );

  const active = agents.find((agent) => agent.value === value);
  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      data-slot="thinking-orbs-relay"
      className={slots.relay({ className })}
      {...props}
    >
      <canvas ref={canvas} aria-hidden="true" className={slots.relayCanvas()} style={{ height }} />
      <span role="status" className="sr-only">
        {active ? `${active.label}: ${NAMES[active.state ?? 'thinking']}` : ''}
      </span>
      {agents.map((agent) => (
        <div
          key={agent.value}
          data-slot="thinking-orbs-agent"
          className={slots.agent()}
          style={{ paddingTop: height + 12 } as CSSProperties}
        >
          <span data-active={agent.value === value ? '' : undefined} className={slots.agentName()}>
            {agent.label}
          </span>
          {agent.note != null ? <span className={slots.agentNote()}>{agent.note}</span> : null}
        </div>
      ))}
    </div>
  );
}
ThinkingOrbsRelay.displayName = 'ThinkingOrbs.Relay';

export const ThinkingOrbs = Object.assign(ThinkingOrbsRoot, {
  Label: ThinkingOrbsLabel,
  Relay: ThinkingOrbsRelay,
});

export { ThinkingOrbsLabel, ThinkingOrbsRelay };
