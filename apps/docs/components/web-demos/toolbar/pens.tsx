'use client';

import { Redo02Icon, Undo02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useRef, useState, type PointerEvent } from 'react';
import { Toolbar } from 'panelui-web/toolbar';

const PENS = [
  { value: 'pen', label: 'Pen', shortcut: 'P', wide: 1, opacity: 1 },
  { value: 'marker', label: 'Marker', shortcut: 'M', wide: 3.2, opacity: 0.4 },
  { value: 'pencil', label: 'Pencil', shortcut: 'N', wide: 0.6, opacity: 0.75 },
];

const COLOURS = [
  { value: 'var(--foreground)', label: 'Ink' },
  { value: 'var(--info)', label: 'Blue' },
  { value: 'var(--success)', label: 'Green' },
  { value: 'var(--destructive)', label: 'Red' },
];

const SIZES = [3, 5, 8];

interface Stroke {
  d: string;
  colour: string;
  width: number;
  opacity: number;
}

/** A pen standing in the strip, its tip up and in the colour it draws. */
function Pen({ kind, colour }: { kind: string; colour: string }) {
  return (
    <svg viewBox="0 0 24 52" className="size-full" aria-hidden="true">
      <g fill="var(--muted)" stroke="color-mix(in oklab, var(--foreground) 28%, transparent)" strokeWidth="1">
        {kind === 'marker' ? (
          <path d="M6 22h12v30H6zM8 14h8l2 8H6z" />
        ) : kind === 'pencil' ? (
          <path d="M7 20h10v32H7zM12 5l5 15H7z" />
        ) : (
          <path d="M7 22c0-4 2-7 3.5-11h3C15 15 17 18 17 22v30H7z" />
        )}
      </g>
      {kind === 'marker' ? (
        <path d="M9 14V8l6-3v9z" style={{ fill: colour }} />
      ) : kind === 'pencil' ? (
        <path d="m12 5 1.9 5.6h-3.8z" style={{ fill: colour }} />
      ) : (
        <path d="M12 4l1.6 7h-3.2z" style={{ fill: colour }} />
      )}
      <path d={kind === 'marker' ? 'M6 28h12v4H6z' : 'M7 28h10v4H7z'} style={{ fill: colour }} />
    </svg>
  );
}

export default function ToolbarPens() {
  const [pen, setPen] = useState('pen');
  const [colour, setColour] = useState(COLOURS[1]!.value);
  const [size, setSize] = useState(SIZES[1]!);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [undone, setUndone] = useState<Stroke[]>([]);
  const drawing = useRef(false);
  const kind = PENS.find((each) => each.value === pen)!;

  const point = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return `${(event.clientX - box.left).toFixed(1)} ${(event.clientY - box.top).toFixed(1)}`;
  };

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-10">
      <svg
        className="h-36 w-full cursor-crosshair touch-none rounded-2xl border border-dashed"
        role="img"
        aria-label="Somewhere to draw"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drawing.current = true;
          setUndone([]);
          setStrokes([
            ...strokes,
            { d: `M${point(event)}l0 0`, colour, width: size * kind.wide, opacity: kind.opacity },
          ]);
        }}
        onPointerMove={(event) => {
          if (!drawing.current) return;
          const to = point(event);
          setStrokes((list) => [
            ...list.slice(0, -1),
            { ...list[list.length - 1]!, d: `${list[list.length - 1]!.d}L${to}` },
          ]);
        }}
        onPointerUp={() => {
          drawing.current = false;
        }}
      >
        {strokes.map((stroke, index) => (
          <path
            key={index}
            d={stroke.d}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ stroke: stroke.colour, strokeWidth: stroke.width, opacity: stroke.opacity }}
          />
        ))}
      </svg>

      <Toolbar shape="pill" aria-label="Pens" tooltipSide="top">
        <Toolbar.Handle />
        <Toolbar.Group tone="none" value={pen} onValueChange={setPen} aria-label="Pen">
          {PENS.map(({ value, label, shortcut }) => (
            <Toolbar.Tool
              key={value}
              value={value}
              label={label}
              shortcut={shortcut}
              // Each stands in the strip with its foot out of sight, and the chosen one rises out of it.
              className="items-start overflow-visible px-0 hover:bg-transparent active:scale-100"
            >
              <span className="relative block h-full w-9 overflow-visible [clip-path:inset(-3rem_-1rem_-0.3rem_-1rem)]">
                <span
                  className={`absolute inset-x-0 top-0 flex justify-center transition-transform duration-300 ease-[cubic-bezier(0.3,1.5,0.5,1)] motion-reduce:transition-none ${
                    pen === value ? '-translate-y-3.5' : 'translate-y-1'
                  }`}
                >
                  <span className="block h-14 w-7">
                    <Pen kind={value} colour={colour} />
                  </span>
                </span>
              </span>
            </Toolbar.Tool>
          ))}
        </Toolbar.Group>
        <Toolbar.Separator variant="dashed" />
        <Toolbar.Group
          tone="none"
          value={String(size)}
          onValueChange={(next) => setSize(Number(next))}
          aria-label="Size"
          className="max-sm:hidden"
        >
          {SIZES.map((each, index) => (
            <Toolbar.Tool
              key={each}
              value={String(each)}
              label={['Thin', 'Medium', 'Thick'][index]}
              className="min-w-8 px-0 data-pressed:bg-foreground/[0.08] data-pressed:hover:bg-foreground/[0.08]"
            >
              <span className="rounded-full bg-current" style={{ width: each * 1.6, height: each * 1.6 }} />
            </Toolbar.Tool>
          ))}
        </Toolbar.Group>
        <Toolbar.Separator variant="dashed" className="max-sm:hidden" />
        <Toolbar.Group tone="none" value={colour} onValueChange={setColour} aria-label="Colour">
          {COLOURS.map(({ value, label }) => (
            <Toolbar.Tool key={value} value={value} label={label} className="min-w-8 px-0 hover:bg-transparent">
              <span
                className={`size-5 rounded-full transition-[box-shadow] ${
                  colour === value ? 'ring-2 ring-foreground/60 ring-offset-2 ring-offset-popover' : ''
                }`}
                style={{ background: value }}
              />
            </Toolbar.Tool>
          ))}
        </Toolbar.Group>
        <Toolbar.Separator variant="dashed" className="max-sm:hidden" />
        <Toolbar.Button
          label="Undo"
          className="max-sm:hidden"
          shortcut="⌘Z"
          disabled={strokes.length === 0}
          onClick={() => {
            setUndone([...undone, strokes[strokes.length - 1]!]);
            setStrokes(strokes.slice(0, -1));
          }}
        >
          <HugeiconsIcon icon={Undo02Icon} />
        </Toolbar.Button>
        <Toolbar.Button
          label="Redo"
          className="max-sm:hidden"
          shortcut="⇧⌘Z"
          disabled={undone.length === 0}
          onClick={() => {
            setStrokes([...strokes, undone[undone.length - 1]!]);
            setUndone(undone.slice(0, -1));
          }}
        >
          <HugeiconsIcon icon={Redo02Icon} />
        </Toolbar.Button>
      </Toolbar>
    </div>
  );
}
