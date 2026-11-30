'use client';

/**
 * Toolbar — a strip of tools and actions for an editor: one tool chosen at a
 * time, and buttons that act at once.
 *
 * ```tsx
 * <Toolbar shortcuts>
 *   <Toolbar.Group defaultValue="select" aria-label="Tools">
 *     <Toolbar.Tool value="select" label="Select" shortcut="V"><PointerIcon /></Toolbar.Tool>
 *     <Toolbar.Tool value="pen" label="Pen" shortcut="P"><PenIcon /></Toolbar.Tool>
 *   </Toolbar.Group>
 *   <Toolbar.Separator />
 *   <Toolbar.Button label="Undo" shortcut="⌘Z"><UndoIcon /></Toolbar.Button>
 * </Toolbar>
 * ```
 *
 * ## One marker, and it travels
 *
 * The chosen tool sits on a filled marker in the primary colour. There is
 * one marker per group and it glides from tool to tool, so changing tools
 * reads as moving a hand along the strip rather than as one button going
 * dark while another lights up.
 *
 * ## Tools and actions are different things
 *
 * `Toolbar.Tool` is a mode: exactly one in a `Toolbar.Group` is on, and it
 * stays on until another is chosen. `Toolbar.Button` is an action, undo or
 * zoom, and leaves nothing behind. Keeping the two apart is what lets the
 * strip say at a glance which mode the editor is in.
 *
 * A `Toolbar.Toggle` is the third kind: on or off by itself, whatever the
 * others are, like bold or a muted microphone.
 *
 * ## A strip that changes with the work
 *
 * `Toolbar.Views` holds several sets of controls and shows one. Going from
 * one to the next, the strip grows or shrinks to the new set instead of
 * jumping to it, so it stays the same object under the hand.
 *
 * ## A handle to move it
 *
 * `Toolbar.Handle`, written first, is a darker tab behind the strip's leading
 * end, with the strip's rounded end laid over it. Dragging it moves the whole toolbar within its parent, and with focus
 * on it the arrow keys move it in steps. It is not one of the strip's stops:
 * the arrow keys move the toolbar there, not along it.
 *
 * ## The keyboard
 *
 * Arrow keys move along the strip and Home and End jump to its ends. Give a
 * tool or button a `shortcut` and its tooltip shows the key; set `shortcuts`
 * on the toolbar and a single key press, anywhere on the page outside a text
 * field, chooses that tool or presses that button.
 */
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar';
import { Tooltip } from '@base-ui/react/tooltip';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import { tv } from 'tailwind-variants';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import type { ElementType as RenderElementType } from 'react';

/** Draws a part as another element, or composes it with a component: `render={<a href="/" />}`. */
type RenderProp<Tag extends RenderElementType> = { render?: useRender.ComponentProps<Tag>['render'] };

export type ToolbarVariant = 'floating' | 'inline';
export type ToolbarSize = 'sm' | 'md' | 'lg';

const toolbarVariants = tv({
  slots: {
    root: [
      'group/toolbar relative inline-flex w-fit max-w-full min-w-0 items-center gap-0.5 outline-none',
      'data-[orientation=vertical]:flex-col',
      'data-disabled:pointer-events-none data-disabled:opacity-50',
    ],
    group: 'group/tools relative isolate flex items-center gap-0.5 group-data-[orientation=vertical]/toolbar:flex-col',
    marker: [
      'pointer-events-none absolute -z-10 rounded-(--toolbar-radius) bg-primary opacity-0 data-ready:opacity-100',
      'shadow-[0_1px_2px_rgb(0_0_0/0.18),inset_0_1px_0_rgb(255_255_255/0.18)]',
      'top-(--marker-y) left-(--marker-x) h-(--marker-h) w-(--marker-w)',
      'data-ready:transition-[left,top,width,height] data-ready:duration-[380ms] data-ready:ease-[cubic-bezier(0.3,1.2,0.4,1)] motion-reduce:transition-none',
    ],
    item: [
      'relative inline-flex h-(--toolbar-item) min-w-(--toolbar-item) shrink-0 cursor-pointer items-center justify-center gap-0.5 rounded-(--toolbar-radius) px-[calc((var(--toolbar-item)-var(--toolbar-icon))/2)]',
      'text-muted-foreground outline-none select-none transition-[color,background-color,scale] duration-150',
      'hover:bg-foreground/[0.06] hover:text-foreground active:scale-[0.94]',
      'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
      'data-disabled:pointer-events-none data-disabled:opacity-40 disabled:pointer-events-none disabled:opacity-40',
      // Menus opened from the strip keep their button marked while open.
      'data-popup-open:bg-foreground/[0.08] data-popup-open:text-foreground',
      '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-(--toolbar-icon)',
      // A button that is only a caret is the options of the tool before it:
      // a slim chevron against that tool, with no fill of its own.
      'has-[>[data-slot=toolbar-caret]:only-child]:w-3.5 has-[>[data-slot=toolbar-caret]:only-child]:min-w-0 has-[>[data-slot=toolbar-caret]:only-child]:px-0',
      'has-[>[data-slot=toolbar-caret]:only-child]:bg-transparent has-[>[data-slot=toolbar-caret]:only-child]:active:scale-100',
      'has-[>[data-slot=toolbar-caret]:only-child]:data-popup-open:bg-transparent',
    ],
    // A chosen tool sits on the marker; the hover fill would hide it.
    tool: [
      'data-pressed:bg-transparent data-pressed:text-primary-foreground data-pressed:hover:bg-transparent',
      'group-data-[tone=info]/tools:data-pressed:text-white group-data-[tone=none]/tools:data-pressed:text-foreground',
    ],
    // A tab behind the strip's leading end: darker than the strip, peeking
    // out to its start, with the strip's rounded end laid over it. The strip
    // draws its surface as a layer that starts partway along the tab, so the
    // tab can sit beneath it.
    handle: [
      'absolute inset-y-0 start-0 -z-20 flex w-[calc(var(--toolbar-grip)+var(--toolbar-item)*0.5+var(--toolbar-pad))] cursor-grab touch-none items-center rounded-s-[inherit] outline-none',
      'ps-[calc(var(--toolbar-grip)*0.5-5px)] text-muted-foreground/60 hover:text-foreground focus-visible:text-foreground',
      'bg-[color-mix(in_oklab,var(--popover),black_7%)] shadow-[0_10px_30px_-14px_rgb(0_0_0/0.35)] ring-1 ring-foreground/[0.06]',
      'dark:bg-[color-mix(in_oklab,var(--popover),black_40%)] dark:ring-foreground/[0.06]',
      'transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring',
      'data-dragging:cursor-grabbing data-dragging:text-foreground',
    ],
    inset: [
      'h-(--toolbar-item) w-auto gap-2 rounded-full px-5 text-[0.9375rem] font-medium text-foreground',
      'bg-[color-mix(in_oklab,var(--popover),black_5%)] shadow-[inset_0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-foreground/[0.08]',
      'dark:bg-[color-mix(in_oklab,var(--popover),black_30%)] dark:ring-foreground/[0.1]',
      'hover:bg-[color-mix(in_oklab,var(--popover),black_9%)] dark:hover:bg-[color-mix(in_oklab,var(--popover),black_18%)]',
    ],
    // On by itself: a tint of the theme's blue, so it is not taken for the chosen tool.
    toggle: [
      'data-pressed:bg-info/14 data-pressed:text-[color-mix(in_oklab,var(--info),var(--foreground)_25%)] data-pressed:hover:bg-info/20',
      'dark:data-pressed:text-[color-mix(in_oklab,var(--info),white_25%)]',
    ],
    toggleDestructive: [
      'data-pressed:bg-destructive/14 data-pressed:text-destructive data-pressed:hover:bg-destructive/20 dark:data-pressed:text-[color-mix(in_oklab,var(--destructive),white_15%)]',
    ],
    insetDestructive: [
      'bg-destructive text-white ring-0 shadow-none hover:bg-[color-mix(in_oklab,var(--destructive),black_10%)] hover:text-white dark:bg-destructive dark:ring-0 dark:hover:bg-[color-mix(in_oklab,var(--destructive),black_12%)]',
    ],
    text: 'flex h-(--toolbar-item) shrink-0 items-center px-2 text-sm whitespace-nowrap text-muted-foreground tabular-nums',
    field: [
      'h-(--toolbar-item) w-56 min-w-0 rounded-full bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/70',
      'group-data-[orientation=vertical]/toolbar:w-auto',
    ],
    views: [
      // With less room than the set needs, the set is scrolled through.
      'relative flex min-w-0 shrink overflow-x-auto overflow-y-hidden [scrollbar-width:none] transition-[width] duration-[420ms] ease-[cubic-bezier(0.3,1.1,0.4,1)] motion-reduce:transition-none',
    ],
    view: [
      'flex w-max shrink-0 items-center gap-0.5 transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none',
      'starting:translate-y-1.5 starting:opacity-0',
      'data-leaving:pointer-events-none data-leaving:absolute data-leaving:inset-y-0 data-leaving:start-0 data-leaving:-translate-y-1.5 data-leaving:opacity-0',
    ],
    // Something is happening and will go on until it is stopped: a dot that breathes.
    live: 'relative me-1 ms-2 flex size-2.5 shrink-0 rounded-full bg-destructive before:absolute before:inset-0 before:rounded-full before:bg-destructive data-paused:bg-muted-foreground/60 data-paused:before:hidden before:animate-ping motion-reduce:before:animate-none',
    meter: 'pointer-events-none flex h-3.5 items-center gap-[2px]',
    meterBar: 'h-full w-[2.5px] origin-center rounded-full bg-current transition-transform duration-100 ease-out motion-reduce:transition-none',
    separator: [
      'mx-1 h-[calc(var(--toolbar-item)*0.5)] w-px shrink-0 rounded-full bg-foreground/15',
      'data-[orientation=horizontal]:mx-0 data-[orientation=horizontal]:my-1 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-[calc(var(--toolbar-item)*0.5)]',
    ],
    caret: [
      'pointer-events-none -me-1 flex size-3 shrink-0 items-center justify-center opacity-60 transition-opacity duration-150 [&_svg]:size-3',
      // On its own it takes its button's colour: muted until the hand is on
      // it or its menu is open.
      'only:me-0 only:opacity-100 motion-reduce:transition-none',
    ],
    tooltip: [
      'flex origin-(--transform-origin) items-center gap-2 rounded-lg bg-foreground px-2 py-1 text-xs font-medium text-background shadow-md',
      'transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:opacity-0',
      'data-instant:duration-0 motion-reduce:transition-none',
    ],
    kbd: 'rounded bg-background/15 px-1 font-sans text-[11px] tabular-nums text-background/80',
  },
  variants: {
    variant: {
      floating: {
        root: [
          'rounded-[calc(var(--toolbar-radius)+var(--toolbar-pad))] bg-popover p-(--toolbar-pad) text-popover-foreground',
          'shadow-[0_10px_30px_-12px_rgb(0_0_0/0.3)] ring-1 ring-foreground/[0.06] dark:ring-foreground/10',
          // A step lighter than the page in dark, so the strip reads as raised.
          'dark:bg-[color-mix(in_oklab,var(--popover),white_5%)]',
          // With a handle the surface moves to a layer that starts along the
          // tab, so the tab can show beneath its rounded end.
          'isolate [--toolbar-grip:calc(var(--toolbar-item)*0.85)]',
          'has-[>[data-slot=toolbar-handle]]:bg-transparent has-[>[data-slot=toolbar-handle]]:shadow-none has-[>[data-slot=toolbar-handle]]:ring-0',
          'has-[>[data-slot=toolbar-handle]]:ps-[calc(var(--toolbar-grip)+var(--toolbar-pad)*2)]',
          "has-[>[data-slot=toolbar-handle]]:before:absolute has-[>[data-slot=toolbar-handle]]:before:inset-y-0 has-[>[data-slot=toolbar-handle]]:before:end-0 has-[>[data-slot=toolbar-handle]]:before:-z-10 has-[>[data-slot=toolbar-handle]]:before:content-['']",
          'has-[>[data-slot=toolbar-handle]]:before:start-[var(--toolbar-grip)] has-[>[data-slot=toolbar-handle]]:before:rounded-[inherit] has-[>[data-slot=toolbar-handle]]:before:bg-popover',
          'has-[>[data-slot=toolbar-handle]]:before:shadow-[0_10px_30px_-12px_rgb(0_0_0/0.3),0_0_0_1px_color-mix(in_oklab,var(--foreground)_7%,transparent)]',
          'dark:has-[>[data-slot=toolbar-handle]]:before:bg-[color-mix(in_oklab,var(--popover),white_5%)]',
        ],
      },
      inline: {},
    },
    shape: {
      rounded: {},
      /** Fully round ends, for a strip that floats over a canvas. */
      pill: { root: 'rounded-full' },
    },
    size: {
      sm: {
        root: '[--toolbar-item:1.75rem] [--toolbar-icon:0.875rem] [--toolbar-radius:0.5rem] [--toolbar-pad:0.25rem]',
      },
      md: {
        root: '[--toolbar-item:2.25rem] [--toolbar-icon:1.125rem] [--toolbar-radius:0.75rem] [--toolbar-pad:0.3125rem]',
      },
      lg: {
        root: '[--toolbar-item:2.75rem] [--toolbar-icon:1.25rem] [--toolbar-radius:0.875rem] [--toolbar-pad:0.375rem]',
      },
    },
  },
  defaultVariants: { variant: 'floating', size: 'md', shape: 'rounded' },
});

type Orientation = 'horizontal' | 'vertical';

interface ToolbarContextValue {
  orientation: Orientation;
  /** Lets a tool or button answer a key press. Returns the undo. */
  bind(key: string, run: () => void): () => void;
}

const ToolbarContext = createContext<ToolbarContextValue | null>(null);

function useToolbar(part: string) {
  const context = useContext(ToolbarContext);
  if (!context) throw new Error(`${part} must be used inside a <Toolbar>.`);
  return context;
}

/** Whether a key press belongs to something being typed into. */
function typing(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"]')
  );
}

/** The key a shortcut is pressed with, when it is one key on its own: "V" is, "⌘Z" is not. */
function plainKey(shortcut: string) {
  return [...shortcut].length === 1 && !'⌘⌥⌃⇧'.includes(shortcut) ? shortcut.toLowerCase() : null;
}

export interface ToolbarProps extends Omit<BaseToolbar.Root.Props, 'className' | 'style'> {
  /** `floating` sits on a raised surface of its own; `inline` draws only the buttons. Default `floating`. */
  variant?: ToolbarVariant;
  /** The size of every button in it. Default `md`. */
  size?: ToolbarSize;
  /**
   * Answer single-key shortcuts anywhere on the page: a key in a tool's or
   * button's `shortcut` chooses that tool or presses that button. Keys typed
   * into a field are left alone. Off by default; turn it on for the one
   * toolbar that owns the page.
   */
  shortcuts?: boolean;
  /** Which side of a button its tooltip opens on. Default below a row and beside a column. */
  tooltipSide?: 'top' | 'bottom' | 'left' | 'right';
  /** `pill` gives a floating strip fully round ends. Default `rounded`. */
  shape?: 'rounded' | 'pill';
  className?: string;
  style?: CSSProperties;
}

const TooltipSideContext = createContext<'top' | 'bottom' | 'left' | 'right'>('bottom');

/** The strip. `orientation="vertical"` stands it up as a rail. */
function ToolbarRoot({
  variant,
  size,
  shortcuts = false,
  tooltipSide,
  shape,
  orientation = 'horizontal',
  className,
  children,
  ...props
}: ToolbarProps) {
  const slots = toolbarVariants({ variant, size, shape });
  const bindings = useRef(new Map<string, () => void>());

  useEffect(() => {
    if (!shortcuts) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented || typing(event.target)) return;
      const run = bindings.current.get(event.key.toLowerCase());
      if (!run) return;
      event.preventDefault();
      run();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [shortcuts]);

  const context = useMemo<ToolbarContextValue>(
    () => ({
      orientation,
      bind: (key, run) => {
        bindings.current.set(key, run);
        return () => {
          if (bindings.current.get(key) === run) bindings.current.delete(key);
        };
      },
    }),
    [orientation]
  );

  return (
    <ToolbarContext.Provider value={context}>
      <TooltipSideContext.Provider value={tooltipSide ?? (orientation === 'vertical' ? 'right' : 'bottom')}>
        <Tooltip.Provider delay={500} closeDelay={0}>
          <BaseToolbar.Root
            data-slot="toolbar"
            orientation={orientation}
            className={slots.root({ className })}
            {...props}
          >
            {children}
          </BaseToolbar.Root>
        </Tooltip.Provider>
      </TooltipSideContext.Provider>
    </ToolbarContext.Provider>
  );
}
ToolbarRoot.displayName = 'Toolbar';

interface GroupContextValue {
  choose(value: string): void;
}

const GroupContext = createContext<GroupContextValue | null>(null);

export interface ToolbarGroupProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'dir'> {
  /** The chosen tool's `value`, when the caller holds it. */
  value?: string;
  /** The tool chosen at first, when the caller does not hold it. */
  defaultValue?: string;
  /** Called with the `value` of the tool that was chosen. */
  onValueChange?: (value: string) => void;
  /** Turns every tool in the group off. */
  disabled?: boolean;
  /**
   * The marker's fill: `primary`, `info` for the theme's blue, or `none` for tools that show they are
   * chosen some other way, such as a pen that rises. Default `primary`.
   */
  tone?: 'primary' | 'info' | 'none';
}

/**
 * Tools of which exactly one is on: the select tool, the pen, the shape.
 * Choosing the one already on leaves it on.
 */
function ToolbarGroup({
  value: valueProp,
  defaultValue,
  onValueChange,
  disabled,
  tone = 'primary',
  className,
  children,
  ...props
}: ToolbarGroupProps) {
  const { orientation } = useToolbar('Toolbar.Group');
  const slots = toolbarVariants();
  const [inner, setInner] = useState(defaultValue ?? '');
  const value = valueProp ?? inner;
  const live = useRef({ onValueChange, controlled: valueProp !== undefined });
  live.current = { onValueChange, controlled: valueProp !== undefined };

  const choose = useCallback((next: string) => {
    if (!live.current.controlled) setInner(next);
    live.current.onValueChange?.(next);
  }, []);

  // The marker follows the chosen tool, measured where it sits in the group.
  const group = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  useIsomorphicLayoutEffect(() => {
    const box = group.current;
    const mark = marker.current;
    if (!box || !mark) return;
    const place = () => {
      const tool = box.querySelector<HTMLElement>(':scope > [data-pressed], :scope > * > [data-pressed]');
      if (!tool) {
        mark.removeAttribute('data-ready');
        return;
      }
      mark.style.setProperty('--marker-x', `${tool.offsetLeft}px`);
      mark.style.setProperty('--marker-y', `${tool.offsetTop}px`);
      mark.style.setProperty('--marker-w', `${tool.offsetWidth}px`);
      mark.style.setProperty('--marker-h', `${tool.offsetHeight}px`);
      // Shown only once placed, so it never slides in from the corner.
      requestAnimationFrame(() => mark.setAttribute('data-ready', ''));
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => observer.disconnect();
  }, [value]);

  return (
    <GroupContext.Provider value={useMemo(() => ({ choose }), [choose])}>
      <ToggleGroup
        ref={group}
        data-slot="toolbar-group"
        value={value ? [value] : []}
        onValueChange={(next) => {
          // A tool cannot be switched off by choosing it again.
          const picked = next.find((each) => each !== value) ?? next[0];
          if (picked && picked !== value) choose(picked);
        }}
        orientation={orientation}
        disabled={disabled}
        data-tone={tone}
        className={slots.group({ className })}
        {...props}
      >
        <span
          ref={marker}
          aria-hidden
          data-slot="toolbar-marker"
          className={slots.marker({ className: tone === 'info' ? 'bg-info' : tone === 'none' ? 'hidden' : undefined })}
        />
        {children}
      </ToggleGroup>
    </GroupContext.Provider>
  );
}
ToolbarGroup.displayName = 'Toolbar.Group';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Wraps a button in its tooltip, when it has something to say. */
function WithTooltip({ label, shortcut, trigger }: { label?: string; shortcut?: string; trigger: ReactElement }) {
  const side = useContext(TooltipSideContext);
  const slots = toolbarVariants();
  if (!label) return trigger;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={trigger} />
      <Tooltip.Portal>
        <Tooltip.Positioner side={side} sideOffset={10} className="z-50">
          <Tooltip.Popup data-slot="toolbar-tooltip" className={slots.tooltip()}>
            {label}
            {shortcut ? <kbd className={slots.kbd()}>{shortcut}</kbd> : null}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/** Answers the toolbar's single-key shortcut, when there is one. */
function useShortcut(shortcut: string | undefined, run: () => void) {
  const { bind } = useToolbar('A toolbar item');
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    const key = shortcut ? plainKey(shortcut) : null;
    if (!key) return;
    return bind(key, () => latest.current());
  }, [shortcut, bind]);
}

export interface ToolbarToolProps extends Omit<ComponentProps<'button'>, 'value' | 'children'> {
  /** Names the tool in its group's `value`. */
  value: string;
  /** What the tool is called: its tooltip, and what a screen reader reads. */
  label?: string;
  /** The key that chooses it, shown in the tooltip, such as `V`. */
  shortcut?: string;
  /** Usually an icon, and a `Toolbar.Caret` when it has options. */
  children?: ReactNode;
}

/** One tool in a `Toolbar.Group`. Choosing it moves the marker onto it. */
function ToolbarTool({ value, label, shortcut, className, children, disabled, ...props }: ToolbarToolProps) {
  const group = useContext(GroupContext);
  if (!group) throw new Error('Toolbar.Tool must be used inside a <Toolbar.Group>.');
  const slots = toolbarVariants();
  useShortcut(disabled ? undefined : shortcut, () => group.choose(value));
  return (
    <WithTooltip
      label={label}
      shortcut={shortcut}
      trigger={
        <BaseToolbar.Button
          data-slot="toolbar-tool"
          aria-label={label}
          disabled={disabled}
          className={slots.item({ className: [slots.tool(), className] })}
          render={<Toggle value={value} />}
          {...props}
        >
          {children}
        </BaseToolbar.Button>
      }
    />
  );
}
ToolbarTool.displayName = 'Toolbar.Tool';

export interface ToolbarButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What it does: its tooltip, and what a screen reader reads. */
  label?: string;
  /** The key or keys that press it, shown in the tooltip, such as `⌘Z`. A single key is also answered. */
  shortcut?: string;
  /**
   * Another trigger to be the button, such as a `Menu.Trigger`, so a menu
   * opens from the strip and keeps its place in the arrow-key order.
   */
  render?: ReactElement;
  /**
   * `default` is an icon on the strip. `inset` is a labelled pill set into
   * the strip, for the one action that finishes what the tools were for:
   * "Copy all", "Export". Default `default`.
   */
  variant?: 'default' | 'inset';
  /** `destructive` fills an `inset` button in the destructive role, for the action that ends something. Default `default`. */
  tone?: 'default' | 'destructive';
  /** Usually an icon, or a word for `inset`. */
  children?: ReactNode;
}

/** An action on the strip: undo, zoom, export. It does not stay on. */
function ToolbarButton({
  label,
  shortcut,
  render,
  variant = 'default',
  tone = 'default',
  className,
  children,
  ...props
}: ToolbarButtonProps) {
  const slots = toolbarVariants();
  const self = useRef<HTMLButtonElement>(null);
  useShortcut(props.disabled ? undefined : shortcut, () => self.current?.click());
  return (
    <WithTooltip
      label={label}
      shortcut={shortcut}
      trigger={
        <BaseToolbar.Button
          ref={self}
          data-slot="toolbar-button"
          data-variant={variant}
          aria-label={variant === 'inset' ? undefined : label}
          render={render}
          className={slots.item({
            className: [
              variant === 'inset' && slots.inset(),
              variant === 'inset' && tone === 'destructive' && slots.insetDestructive(),
              className,
            ],
          })}
          {...props}
        >
          {children}
        </BaseToolbar.Button>
      }
    />
  );
}
ToolbarButton.displayName = 'Toolbar.Button';

export interface ToolbarToggleProps extends Omit<ComponentProps<'button'>, 'value' | 'children' | 'onChange'> {
  /** What it turns on: its tooltip, and what a screen reader reads. */
  label?: string;
  /** The key or keys that press it, shown in the tooltip, such as `⌘B`. A single key is also answered. */
  shortcut?: string;
  /** Whether it is on, when the caller holds it. */
  pressed?: boolean;
  /** Whether it is on at first, when the caller does not hold it. Default `false`. */
  defaultPressed?: boolean;
  /** Called with whether it is now on. */
  onPressedChange?: (pressed: boolean) => void;
  /** How it is drawn while on: tinted in the theme's blue, or in the destructive role for something cut off. Default `default`. */
  tone?: 'default' | 'destructive';
  /** Usually an icon. */
  children?: ReactNode;
}

/** A control that is on or off by itself, whatever the others are: bold, a muted microphone. */
function ToolbarToggle({
  label,
  shortcut,
  pressed,
  defaultPressed,
  onPressedChange,
  tone = 'default',
  className,
  children,
  disabled,
  ...props
}: ToolbarToggleProps) {
  const slots = toolbarVariants();
  const self = useRef<HTMLButtonElement>(null);
  useShortcut(disabled ? undefined : shortcut, () => self.current?.click());
  return (
    <WithTooltip
      label={label}
      shortcut={shortcut}
      trigger={
        <BaseToolbar.Button
          ref={self}
          data-slot="toolbar-toggle"
          aria-label={label}
          disabled={disabled}
          className={slots.item({
            className: [tone === 'destructive' ? slots.toggleDestructive() : slots.toggle(), className],
          })}
          render={
            <Toggle
              pressed={pressed}
              defaultPressed={defaultPressed}
              onPressedChange={(next) => onPressedChange?.(next)}
            />
          }
          {...props}
        >
          {children}
        </BaseToolbar.Button>
      }
    />
  );
}
ToolbarToggle.displayName = 'Toolbar.Toggle';

export interface ToolbarTextProps extends ComponentProps<'span'> {}

/** A reading on the strip: a count, a time, a size. */
function ToolbarText({ className, render, ...props }: ToolbarTextProps & RenderProp<'span'>) {
  return useRender({
    defaultTagName: 'span',
    render,
    props: mergeProps({ 'data-slot': 'toolbar-text', className: toolbarVariants().text({ className }) }, props),
  });
}
ToolbarText.displayName = 'Toolbar.Text';

export interface ToolbarFieldProps extends Omit<BaseToolbar.Input.Props, 'className'> {
  className?: string;
}

/** A field on the strip, for the one thing an action asks for: a link's address, a name. */
function ToolbarField({ className, ...props }: ToolbarFieldProps) {
  return <BaseToolbar.Input data-slot="toolbar-field" className={toolbarVariants().field({ className })} {...props} />;
}
ToolbarField.displayName = 'Toolbar.Field';

export interface ToolbarMeterProps extends ComponentProps<'span'> {
  /** How loud, from 0 to 1. */
  level: number;
}

const METER = [0.55, 1, 0.7];

/** Three bars that rise with a level, beside a microphone's icon. */
function ToolbarMeter({ level, className, render, ...props }: ToolbarMeterProps & RenderProp<'span'>) {
  const slots = toolbarVariants();
  const loud = Math.min(1, Math.max(0, level));
  return useRender({
    defaultTagName: 'span',
    render,
    props: mergeProps(
      {
        'aria-hidden': true,
        'data-slot': 'toolbar-meter',
        className: slots.meter({ className }),
        children: METER.map((share) => (
          <span
            key={share}
            className={slots.meterBar()}
            style={{ transform: `scaleY(${0.2 + 0.8 * Math.min(1, loud * share * 1.25)})` }}
          />
        )),
      },
      props
    ),
  });
}
ToolbarMeter.displayName = 'Toolbar.Meter';

export interface ToolbarLiveProps extends ComponentProps<'span'> {
  /** Holds still and turns grey. Default `false`. */
  paused?: boolean;
}

/** A dot that breathes while something is being recorded or sent. */
function ToolbarLive({ paused = false, className, render, ...props }: ToolbarLiveProps & RenderProp<'span'>) {
  return useRender({
    defaultTagName: 'span',
    render,
    props: mergeProps(
      {
        'aria-hidden': true,
        'data-slot': 'toolbar-live',
        'data-paused': paused ? '' : undefined,
        className: toolbarVariants().live({ className }),
      },
      props
    ),
  });
}
ToolbarLive.displayName = 'Toolbar.Live';

const ViewsContext = createContext<string | null>(null);

export interface ToolbarViewsProps extends ComponentProps<'div'> {
  /** The `value` of the `Toolbar.View` to show. */
  value: string;
}

/**
 * Several sets of controls, one of them shown. The strip grows or shrinks to
 * the new set as `value` changes.
 */
function ToolbarViews({ value, className, style, children, ...props }: ToolbarViewsProps) {
  const slots = toolbarVariants();
  const self = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  useIsomorphicLayoutEffect(() => {
    const view = self.current?.querySelector<HTMLElement>(':scope > [data-slot=toolbar-view]:not([data-leaving])');
    if (!view) return;
    const read = () => setWidth(view.offsetWidth);
    read();
    const observer = new ResizeObserver(read);
    observer.observe(view);
    return () => observer.disconnect();
  }, [value]);
  return (
    <ViewsContext.Provider value={value}>
      <div
        ref={self}
        data-slot="toolbar-views"
        className={slots.views({ className })}
        style={{ width: width ?? undefined, ...style }}
        {...props}
      >
        {children}
      </div>
    </ViewsContext.Provider>
  );
}
ToolbarViews.displayName = 'Toolbar.Views';

export interface ToolbarViewProps extends ComponentProps<'div'> {
  /** Names the view in its `Toolbar.Views`. */
  value: string;
}

/** One set of controls in `Toolbar.Views`. It is in the page only while it is shown or on its way out. */
function ToolbarView({ value, className, children, ...props }: ToolbarViewProps) {
  const current = useContext(ViewsContext);
  const slots = toolbarVariants();
  const shown = current === value;
  const [present, setPresent] = useState(shown);
  useEffect(() => {
    if (shown) {
      setPresent(true);
      return;
    }
    const timer = setTimeout(() => setPresent(false), 220);
    return () => clearTimeout(timer);
  }, [shown]);
  if (!shown && !present) return null;
  return (
    <div
      data-slot="toolbar-view"
      data-leaving={shown ? undefined : ''}
      inert={!shown}
      className={slots.view({ className })}
      {...props}
    >
      {children}
    </div>
  );
}
ToolbarView.displayName = 'Toolbar.View';

export interface ToolbarSeparatorProps extends Omit<BaseToolbar.Separator.Props, 'className'> {
  /** `dashed` for a lighter break, such as between the tools and the action that ends the strip. Default `solid`. */
  variant?: 'solid' | 'dashed';
  className?: string;
}

/** A short line between groups of tools that belong apart. */
function ToolbarSeparator({ variant = 'solid', className, ...props }: ToolbarSeparatorProps) {
  const slots = toolbarVariants();
  return (
    <BaseToolbar.Separator
      data-slot="toolbar-separator"
      data-variant={variant}
      className={slots.separator({
        className: [
          variant === 'dashed' &&
            'mx-1.5 h-[calc(var(--toolbar-item)*0.75)] rounded-none bg-transparent bg-[repeating-linear-gradient(to_bottom,var(--foreground)_0_3px,transparent_3px_6px)] opacity-20 data-[orientation=horizontal]:bg-[repeating-linear-gradient(to_right,var(--foreground)_0_3px,transparent_3px_6px)]',
          className,
        ],
      })}
      {...props}
    />
  );
}
ToolbarSeparator.displayName = 'Toolbar.Separator';

export interface ToolbarHandleProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What a screen reader calls it. Default "Move toolbar". */
  label?: string;
  /**
   * The element the toolbar may be moved within. Default its offset parent.
   * The toolbar is kept wholly inside it.
   */
  bounds?: HTMLElement | null | { current: HTMLElement | null };
  /** Called with the toolbar's offset from where it was laid out, after each move. */
  onMove?: (offset: { x: number; y: number }) => void;
  /** Your own grip. Default six dots. */
  children?: ReactNode;
}

/**
 * A grip at the strip's leading end that moves the whole toolbar: drag it,
 * or focus it and use the arrow keys (Shift for bigger steps).
 */
function ToolbarHandle({ label = 'Move toolbar', bounds, onMove, className, children, ...props }: ToolbarHandleProps) {
  const slots = toolbarVariants();
  const self = useRef<HTMLButtonElement>(null);
  const offset = useRef({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; from: { x: number; y: number } } | null>(null);
  const [dragging, setDragging] = useState(false);

  const place = (next: { x: number; y: number }) => {
    const bar = self.current?.closest<HTMLElement>('[data-slot=toolbar]');
    if (!bar) return;
    const area = (bounds && 'current' in bounds ? bounds.current : bounds) ?? (bar.offsetParent as HTMLElement | null);
    let { x, y } = next;
    if (area) {
      // Measured without the current offset, so the limits stay where they are.
      const box = bar.getBoundingClientRect();
      const left = box.left - offset.current.x;
      const top = box.top - offset.current.y;
      const room = area.getBoundingClientRect();
      x = Math.min(room.right - box.width - left, Math.max(room.left - left, x));
      y = Math.min(room.bottom - box.height - top, Math.max(room.top - top, y));
    }
    offset.current = { x, y };
    bar.style.translate = `${x}px ${y}px`;
    onMove?.({ x, y });
  };

  return (
    <button
      ref={self}
      type="button"
      data-slot="toolbar-handle"
      data-dragging={dragging ? '' : undefined}
      aria-label={label}
      aria-roledescription="drag handle"
      className={slots.handle({ className })}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, from: offset.current };
        setDragging(true);
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start) return;
        place({ x: start.from.x + event.clientX - start.x, y: start.from.y + event.clientY - start.y });
      }}
      onPointerUp={() => {
        drag.current = null;
        setDragging(false);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setDragging(false);
      }}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 40 : 10;
        const move = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, -step],
          ArrowDown: [0, step],
        }[event.key];
        if (!move) return;
        // The strip's own arrow-key navigation does not run from here.
        event.preventDefault();
        event.stopPropagation();
        place({ x: offset.current.x + move[0]!, y: offset.current.y + move[1]! });
      }}
      {...props}
    >
      {children ?? (
        <svg viewBox="0 0 10 16" width="10" height="16" fill="currentColor" aria-hidden="true">
          <circle cx="2.5" cy="3" r="1.4" />
          <circle cx="7.5" cy="3" r="1.4" />
          <circle cx="2.5" cy="8" r="1.4" />
          <circle cx="7.5" cy="8" r="1.4" />
          <circle cx="2.5" cy="13" r="1.4" />
          <circle cx="7.5" cy="13" r="1.4" />
        </svg>
      )}
    </button>
  );
}
ToolbarHandle.displayName = 'Toolbar.Handle';

export interface ToolbarCaretProps extends ComponentProps<'span'> {}

/** A small chevron after a tool's icon, saying it opens more choices. */
function ToolbarCaret({ className, children, render, ...props }: ToolbarCaretProps & RenderProp<'span'>) {
  const slots = toolbarVariants();
  return useRender({
    defaultTagName: 'span',
    render,
    props: mergeProps(
      {
        'aria-hidden': true,
        'data-slot': 'toolbar-caret',
        className: slots.caret({ className }),
        children: (
          <>
            {children ?? (
              <svg
                viewBox="0 0 12 12"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3.5 4.75 6 7.25l2.5-2.5" />
              </svg>
            )}
          </>
        ),
      },
      props
    ),
  });
}
ToolbarCaret.displayName = 'Toolbar.Caret';

export const Toolbar = Object.assign(ToolbarRoot, {
  Group: ToolbarGroup,
  Tool: ToolbarTool,
  Button: ToolbarButton,
  Separator: ToolbarSeparator,
  Toggle: ToolbarToggle,
  Text: ToolbarText,
  Field: ToolbarField,
  Meter: ToolbarMeter,
  Live: ToolbarLive,
  Views: ToolbarViews,
  View: ToolbarView,
  Caret: ToolbarCaret,
  Handle: ToolbarHandle,
});

export {
  ToolbarGroup,
  ToolbarTool,
  ToolbarButton,
  ToolbarToggle,
  ToolbarText,
  ToolbarField,
  ToolbarMeter,
  ToolbarLive,
  ToolbarViews,
  ToolbarView,
  ToolbarSeparator,
  ToolbarCaret,
  ToolbarHandle,
  toolbarVariants,
};
