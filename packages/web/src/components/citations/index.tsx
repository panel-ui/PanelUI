'use client';

/**
 * Citations — an answer, and the places it was taken from.
 *
 * ```tsx
 * <Citations sources={sources}>
 *   <Citations.Bubble>
 *     <Citations.Content>
 *       <p>
 *         <Citations.Cite source="git">Rebasing makes for a cleaner history.</Citations.Cite>
 *       </p>
 *     </Citations.Content>
 *     <Citations.Tray>Sources</Citations.Tray>
 *   </Citations.Bubble>
 * </Citations>
 * ```
 *
 * ## The marks come first
 *
 * What a reader wants to know before reading a list of links is who is being
 * quoted. The sites' own marks say that in the space of a line, so they are
 * what the bubble keeps at its foot, and the list is what they open into.
 *
 * ## Nothing is drawn twice
 *
 * Opening the tray does not fade one set of marks out and another in. Each
 * mark leaves the pile and comes to rest at the head of its own row, so the
 * row a reader looks at next is the one their eye has followed there.
 *
 * ## Sentences and sources light each other
 *
 * A sentence wrapped in `Citations.Cite` is lit while its source is pointed
 * at, and in the margin its note is lit while the sentence is. They are
 * matched by `id`, so one source can back several sentences and one sentence
 * several sources.
 *
 * ## Five ways to show them
 *
 * `Tray` rises over the answer. `Dock` hangs a row of marks on the bubble's
 * edge that fans out. `Flip` turns the bubble over. `Margin` sets a note
 * beside each sentence. `Citation` is a chip in the text, and goes with any
 * of them or stands alone.
 */
import { PreviewCard } from '@base-ui/react/preview-card';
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
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import type { ElementType as RenderElementType } from 'react';
import { ThinkingOrbs, type ThinkingOrbsState } from '../thinking-orbs';

/** Draws a part as another element, or composes it with a component: `render={<a href="/" />}`. */
type RenderProp<Tag extends RenderElementType> = { render?: useRender.ComponentProps<Tag>['render'] };

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const citationsVariants = tv({
  slots: {
    root: 'group/citations relative flex w-full min-w-0 flex-col gap-2.5 text-foreground',
    status: 'ms-1',
    // The bubble. In dark it is set into the page, so the tray on it reads as raised.
    bubble: [
      'relative isolate min-w-0 rounded-[1.75rem] bg-muted p-2 dark:bg-[color-mix(in_oklab,var(--background),black_42%)]',
      'ring-1 ring-foreground/[0.04] dark:ring-foreground/[0.06]',
    ],
    content: [
      'min-w-0 px-4 pt-3.5 pb-4 text-[0.9375rem] leading-7 [overflow-wrap:anywhere] transition-opacity duration-300 motion-reduce:transition-none',
      '[&_p]:my-3 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_strong]:font-semibold',
      '[&_ul]:my-3 [&_ul]:list-disc [&_ul]:ps-5 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:ps-5 [&_li]:my-1 [&_li::marker]:text-muted-foreground',
      '[&_a:not([data-slot])]:underline [&_a:not([data-slot])]:underline-offset-4',
      '[&_:not(pre)>code]:rounded-md [&_:not(pre)>code]:bg-foreground/[0.07] [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[0.8125rem]',
    ],
    pending: 'absolute inset-x-6 top-7 flex flex-col gap-3.5',
    pendingLine: 'h-2.5 animate-pulse rounded-full bg-foreground/[0.08] motion-reduce:animate-none',
    // The lit sentence: a wash and a hairline under it, carried across lines.
    cite: [
      'rounded-[3px] [box-decoration-break:clone] transition-[background-color,box-shadow,color] duration-200 motion-reduce:transition-none',
      'data-lit:bg-info/12 data-lit:shadow-[inset_0_-1.5px_0_color-mix(in_oklab,var(--info)_70%,transparent)] data-lit:text-foreground',
    ],
    citation: [
      'relative -top-px mx-0.5 inline-flex h-5 max-w-40 cursor-pointer items-center gap-1 rounded-full bg-foreground/[0.07] ps-0.5 pe-1.5 align-middle',
      'text-[0.6875rem] font-medium leading-none text-muted-foreground no-underline outline-none',
      'transition-[background-color,color,opacity,scale] duration-150 hover:bg-foreground/[0.13] hover:text-foreground data-popup-open:bg-foreground/[0.13] data-popup-open:text-foreground',
      'focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none starting:scale-90 starting:opacity-0',
    ],
    citationMore: 'shrink-0 whitespace-nowrap text-muted-foreground/70 tabular-nums',
    mark: [
      'inline-flex size-4 shrink-0 items-center justify-center overflow-hidden rounded-full bg-foreground text-[0.5625rem] font-semibold uppercase leading-none text-background',
      '[&>img]:size-full [&>img]:object-cover [&>svg]:size-full',
    ],
    card: [
      'z-50 w-80 max-w-[calc(100vw-1rem)] origin-(--transform-origin) rounded-[1.25rem] border bg-popover p-1 text-popover-foreground shadow-lg outline-none',
      'transition-[opacity,scale,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
      'data-starting-style:scale-[0.97] data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-100',
      'motion-reduce:transition-none',
    ],
    cardBody: 'flex flex-col gap-2 px-3 pt-2.5 pb-3',
    cardSite: 'flex items-center gap-2 text-xs text-muted-foreground',
    cardKind: 'ms-auto rounded-full bg-muted px-1.5 py-0.5 text-[0.625rem] font-medium text-muted-foreground',
    cardTitle: 'text-sm font-medium leading-snug text-foreground',
    // The passage hangs off a rail, the way a quotation is set.
    cardQuote:
      'border-s-2 border-foreground/15 ps-2.5 text-[0.8125rem] leading-relaxed text-muted-foreground [&_mark]:bg-transparent [&_mark]:font-medium [&_mark]:text-foreground',
    cardFooter: 'flex h-9 items-center gap-1 rounded-2xl bg-muted/60 px-1.5 text-xs text-muted-foreground',
    cardPager: 'flex items-center tabular-nums',
    cardPagerButton:
      'inline-flex size-6 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35 [&_svg]:size-3.5',
    cardOpen:
      'ms-auto inline-flex h-6 items-center gap-1 rounded-full px-2 font-medium text-foreground no-underline outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3',

    tray: [
      'absolute inset-x-2 bottom-2 z-10 overflow-hidden rounded-[1.375rem] bg-background dark:bg-[color-mix(in_oklab,var(--background),white_5%)]',
      'shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-foreground/[0.05] dark:shadow-none dark:ring-foreground/[0.04]',
      'transition-[height] duration-[480ms] ease-[cubic-bezier(0.25,0.9,0.25,1)] motion-reduce:transition-none',
    ],
    trayHead: [
      'absolute inset-x-0 top-0 z-10 flex h-12 w-full cursor-pointer items-center gap-2 ps-4 pe-2.5 text-start text-sm text-foreground outline-none',
      'rounded-[inherit] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-default',
    ],
    trayLabel: 'min-w-0 flex-1 truncate',
    trayMore:
      'absolute top-0 flex h-12 items-center text-xs tabular-nums text-muted-foreground transition-opacity duration-200 motion-reduce:transition-none',
    trayChevron: [
      'ms-auto flex size-7 shrink-0 items-center justify-center rounded-full border border-foreground/15 text-muted-foreground transition-[color,border-color] duration-150',
      'group-hover/tray:border-foreground/30 group-hover/tray:text-foreground [&_svg]:size-3.5 [&_svg]:transition-transform [&_svg]:duration-[420ms] [&_svg]:ease-[cubic-bezier(0.32,1.16,0.4,1)] motion-reduce:[&_svg]:transition-none',
    ],
    trayList: 'absolute inset-x-2 top-12 flex flex-col pb-2',
    row: [
      'flex h-11 min-w-0 items-center gap-2 rounded-2xl ps-12 pe-3 text-sm text-foreground no-underline outline-none',
      'transition-[background-color,opacity,translate] duration-200 hover:bg-foreground/[0.05] focus-visible:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-ring/60 motion-reduce:transition-none',
    ],
    rowSite: 'shrink-0',
    rowTitle: 'min-w-0 truncate text-muted-foreground',
    rowEnd: 'ms-auto shrink-0 ps-2 tabular-nums text-muted-foreground',
    // Two layers, so a mark's travel across and its travel down can be eased apart and it swings into its row.
    flyY: 'pointer-events-none absolute start-0 top-0 z-20 motion-reduce:transition-none',
    flyX: 'block motion-reduce:transition-none',
    flyMark:
      'relative flex size-7 items-center justify-center overflow-hidden rounded-full bg-foreground text-xs font-semibold uppercase text-background after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_rgb(128_128_128/0.25)] transition-[opacity,scale,box-shadow] duration-300 starting:scale-0 starting:opacity-0 motion-reduce:transition-none [&>img]:size-full [&>svg]:size-full',

    dock: 'relative z-10 -mt-6 flex justify-center',
    dockBar: [
      'flex h-11 items-center rounded-full bg-background px-1.5 shadow-[0_6px_20px_-8px_rgb(0_0_0/0.25)] ring-1 ring-foreground/[0.07]',
      'dark:bg-[color-mix(in_oklab,var(--background),white_7%)] dark:ring-foreground/10',
    ],
    dockItem:
      'group/dock relative flex h-full origin-bottom cursor-pointer items-center rounded-full no-underline outline-none transition-[margin] duration-[420ms] ease-[cubic-bezier(0.32,1.2,0.4,1)] motion-reduce:transition-none',
    dockMark: [
      'relative flex size-7 items-center justify-center overflow-hidden rounded-full bg-foreground text-xs font-semibold uppercase text-background after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_rgb(128_128_128/0.25)] ring-2 ring-background dark:ring-[color-mix(in_oklab,var(--background),white_7%)]',
      'origin-bottom transition-[scale,translate] duration-200 ease-out group-focus-visible/dock:ring-ring motion-reduce:transition-none [&>img]:size-full [&>svg]:size-full',
    ],
    dockCount: 'px-2 text-xs font-medium tabular-nums text-muted-foreground',

    flip: '[perspective:1600px]',
    flipCard:
      'relative grid transition-transform duration-[700ms] ease-[cubic-bezier(0.3,1.08,0.4,1)] [transform-style:preserve-3d] motion-reduce:transition-none',
    flipFace: 'col-start-1 row-start-1 flex flex-col [backface-visibility:hidden]',
    flipBack: 'rotate-y-180',
    flipFoot: [
      'mt-auto flex h-12 w-full cursor-pointer items-center gap-3 rounded-[1.375rem] bg-background ps-4 pe-3 text-start text-sm outline-none transition-colors hover:bg-background/70 focus-visible:ring-2 focus-visible:ring-ring',
      'ring-1 ring-foreground/[0.05] dark:bg-[color-mix(in_oklab,var(--background),white_5%)] dark:hover:bg-[color-mix(in_oklab,var(--background),white_8%)] [&>svg]:size-4 [&>svg]:text-muted-foreground',
    ],
    flipMarks: 'ms-auto flex -space-x-2',
    flipMark:
      'relative flex size-7 items-center justify-center overflow-hidden rounded-full bg-foreground text-xs font-semibold uppercase text-background after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_rgb(128_128_128/0.25)] ring-2 ring-background dark:ring-[color-mix(in_oklab,var(--background),white_5%)] [&>img]:size-full [&>svg]:size-full',
    flipList: 'flex flex-col gap-0.5 px-1 pt-1 pb-3',
    flipRow: [
      'grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-[1.25rem] px-3 py-2 text-sm text-foreground no-underline outline-none',
      'transition-colors hover:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-ring/60 [&>svg]:size-3.5 [&>svg]:text-muted-foreground',
    ],

    margin: 'relative',
    note: [
      'flex w-full flex-col gap-1 rounded-2xl px-3 py-2 text-xs text-muted-foreground no-underline outline-none',
      'transition-[background-color,color,top] duration-200 hover:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-ring/60 data-lit:bg-foreground/[0.05] motion-reduce:transition-none',
    ],
    noteHead: 'flex items-center gap-2 text-[0.8125rem] font-medium text-foreground',
    noteText: 'line-clamp-3 leading-relaxed [&_mark]:bg-transparent [&_mark]:text-foreground',
  },
});

/* -------------------------------------------------------------------------- */
/* Sources                                                                    */
/* -------------------------------------------------------------------------- */

export interface CitationSource {
  /** Matches the source to the sentences that cite it. */
  id: string;
  /** The page or document's title. */
  title: string;
  /** Where it is. Chips, cards and rows link to it. */
  url?: string;
  /** The site's name as shown on its row: "Wikipedia". Default its domain. */
  site?: string;
  /** The site's domain: "nature.com". Default the host of `url`. */
  domain?: string;
  /** The site's mark, as an `<img>` or an `<svg>` that fills a circle. Default the domain's first letter. */
  icon?: ReactNode;
  /**
   * The passage the sentence was taken from. Wrap the words that match it in
   * `<mark>` and they are set in the text's colour, the rest muted.
   */
  quote?: ReactNode;
  /** A word for what the passage is, at the card's top corner: "Exact quote", "Summary". */
  kind?: ReactNode;
}

/** The domain a source is shown under. */
export function citationDomain(source: CitationSource) {
  if (source.domain) return source.domain;
  if (!source.url) return '';
  try {
    return new URL(source.url).host.replace(/^www\./, '');
  } catch {
    return source.url;
  }
}

const siteOf = (source: CitationSource) => source.site ?? (citationDomain(source) || source.title);
const glyphOf = (source: CitationSource) => source.icon ?? siteOf(source).charAt(0);
const linkOf = (source: CitationSource) =>
  source.url ? { href: source.url, target: '_blank', rel: 'noreferrer' } : {};

interface CitationsContextValue {
  sources: readonly CitationSource[];
  /** The ids of the sources being pointed at, whose sentences are lit. */
  lit: readonly string[];
  setLit: (ids: readonly string[]) => void;
  /** How many sentences each source backs. */
  counts: Readonly<Record<string, number>>;
  register: (ids: readonly string[]) => () => void;
}

const NOTHING: CitationsContextValue = {
  sources: [],
  lit: [],
  setLit: () => {},
  counts: {},
  register: () => () => {},
};

const CitationsContext = createContext<CitationsContextValue>(NOTHING);

/** What is lit, and the sources, for a part of your own inside `Citations`. */
export function useCitations() {
  return useContext(CitationsContext);
}

export interface CitationsProviderProps {
  /** Every source, once each. */
  sources?: readonly CitationSource[];
  children?: ReactNode;
}

/** The lighting on its own, for an answer drawn by something else. `Citations` and `Message` are each one. */
export function CitationsProvider({ sources = NOTHING.sources, children }: CitationsProviderProps) {
  const [lit, setLit] = useState<readonly string[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const register = useCallback((ids: readonly string[]) => {
    const change = (by: number) =>
      setCounts((held) => {
        const next = { ...held };
        for (const id of ids) next[id] = (next[id] ?? 0) + by;
        return next;
      });
    change(1);
    return () => change(-1);
  }, []);
  const value = useMemo(() => ({ sources, lit, setLit, counts, register }), [sources, lit, counts, register]);
  return <CitationsContext.Provider value={value}>{children}</CitationsContext.Provider>;
}

/** The site's mark, or its first letter. */
export function CitationMark({ source, className }: { source: CitationSource; className?: string }) {
  return (
    <span className={citationsVariants().mark({ className })} aria-hidden="true">
      {glyphOf(source)}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Root, status and content                                                   */
/* -------------------------------------------------------------------------- */

export interface CitationsProps extends ComponentProps<'div'> {
  /** Every source the answer cites, once each, in the order they are listed. */
  sources: readonly CitationSource[];
}

/** An answer and its sources. */
function CitationsRoot({ sources, className, render, ...props }: CitationsProps & RenderProp<'div'>) {
  const element = useRender({
    defaultTagName: 'div',
    render,
    props: mergeProps({ 'data-slot': 'citations', className: citationsVariants().root({ className }) }, props),
  });
  return <CitationsProvider sources={sources}>{element}</CitationsProvider>;
}
CitationsRoot.displayName = 'Citations';

export interface CitationsStatusProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** What is being done, as the orb's shape. Default `searching`. */
  state?: ThinkingOrbsState;
  /** The orb's size in pixels. Default `26`. */
  size?: number;
  /** What is being done, in words. */
  children?: string;
}

/** What is being done about the sources, as a thinking orb and a line: searching, reading, done. */
function CitationsStatus({ state = 'searching', size = 26, className, children, ...props }: CitationsStatusProps) {
  return (
    <ThinkingOrbs
      data-slot="citations-status"
      state={state}
      size={size}
      className={citationsVariants().status({ className })}
      {...props}
    >
      <ThinkingOrbs.Label>{children}</ThinkingOrbs.Label>
    </ThinkingOrbs>
  );
}
CitationsStatus.displayName = 'Citations.Status';

export interface CitationsBubbleProps extends ComponentProps<'div'> {
  /** The answer is on its way: lines stand in for it, at its size, and the marks wait. Default `false`. */
  pending?: boolean;
}

interface BubbleContextValue {
  /** The tray's, while there is one: the room it keeps at the bubble's foot, and how tall the bubble must be. */
  setTray: (tray: { foot: number; open: boolean; height: number } | null) => void;
  covered: boolean;
  pending: boolean;
}

const BubbleContext = createContext<BubbleContextValue>({ setTray: () => {}, covered: false, pending: false });

/** The surface the answer is on. `Citations.Tray` goes in it, after the content. */
function CitationsBubble({ pending = false, className, style, children, ...props }: CitationsBubbleProps) {
  const slots = citationsVariants();
  const [tray, setTray] = useState<{ foot: number; open: boolean; height: number } | null>(null);
  const value = useMemo(() => ({ setTray, covered: tray?.open ?? false, pending }), [tray?.open, pending]);
  return (
    <BubbleContext.Provider value={value}>
      <div
        data-slot="citations-bubble"
        aria-busy={pending || undefined}
        className={slots.bubble({
          className: [
            'transition-[min-height] duration-[480ms] ease-[cubic-bezier(0.25,0.9,0.25,1)] motion-reduce:transition-none',
            className,
          ],
        })}
        style={{
          ...(tray ? { paddingBottom: tray.foot + 8, minHeight: tray.open ? tray.height + 16 : tray.foot + 16 } : {}),
          ...style,
        }}
        {...props}
      >
        {pending ? (
          <span aria-hidden="true" className={slots.pending()}>
            {['w-11/12', 'w-full', 'w-3/5'].map((width) => (
              <span key={width} className={slots.pendingLine({ className: width })} />
            ))}
          </span>
        ) : null}
        {children}
      </div>
    </BubbleContext.Provider>
  );
}
CitationsBubble.displayName = 'Citations.Bubble';

export interface CitationsContentProps extends ComponentProps<'div'> {}

/** The answer, set as prose, so rendered Markdown can go straight in. */
function CitationsContent({ className, render, ...props }: CitationsContentProps & RenderProp<'div'>) {
  const { covered, pending } = useContext(BubbleContext);
  return useRender({
    defaultTagName: 'div',
    render,
    props: mergeProps(
      {
        'data-slot': 'citations-content',
        inert: covered || pending,
        className: citationsVariants().content({ className: [(covered || pending) && 'opacity-0', className] }),
      },
      props
    ),
  });
}
CitationsContent.displayName = 'Citations.Content';

/* -------------------------------------------------------------------------- */
/* Cite and Citation                                                          */
/* -------------------------------------------------------------------------- */

export interface CitationsCiteProps extends ComponentProps<'span'> {
  /** The id, or ids, of the sources this sentence comes from. */
  source: string | readonly string[];
}

const idsOf = (source: string | readonly string[]) => (typeof source === 'string' ? [source] : source);

/**
 * A sentence taken from a source. It is lit while that source's mark, chip,
 * row or note is pointed at or focused.
 */
function CitationsCite({ source, className, ...props }: CitationsCiteProps) {
  const { lit, setLit, register } = useCitations();
  const ids = idsOf(source);
  const key = ids.join(' ');
  useEffect(() => register(key.split(' ').filter(Boolean)), [key, register]);
  const on = ids.some((id) => lit.includes(id));
  return (
    <span
      data-slot="citations-cite"
      data-source={key}
      data-lit={on ? '' : undefined}
      className={citationsVariants().cite({ className })}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setLit(ids)}
      onPointerLeave={() => setLit([])}
      {...props}
    />
  );
}
CitationsCite.displayName = 'Citations.Cite';

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

function ChevronGlyph({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...STROKE}
      className={flip ? '-scale-x-100 rtl:scale-x-100' : 'rtl:-scale-x-100'}
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function OutGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...STROKE}>
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

/** The passage card, which pages when there are several sources. */
function PassageCard({ sources }: { sources: readonly CitationSource[] }) {
  const slots = citationsVariants();
  const [page, setPage] = useState(0);
  const current = sources[Math.min(page, sources.length - 1)];
  if (!current) return null;
  return (
    <>
      <div className={slots.cardBody()}>
        <div className={slots.cardSite()}>
          <CitationMark source={current} className="size-5" />
          <span className="truncate">{citationDomain(current) || siteOf(current)}</span>
          {current.kind != null ? <span className={slots.cardKind()}>{current.kind}</span> : null}
        </div>
        <div className={slots.cardTitle()}>{current.title}</div>
        {current.quote != null ? <blockquote className={slots.cardQuote()}>{current.quote}</blockquote> : null}
      </div>
      {sources.length > 1 || current.url ? (
        <div className={slots.cardFooter()}>
          {sources.length > 1 ? (
            <div className={slots.cardPager()}>
              <button
                type="button"
                aria-label="Previous source"
                disabled={page === 0}
                onClick={() => setPage((value) => Math.max(0, value - 1))}
                className={slots.cardPagerButton()}
              >
                <ChevronGlyph flip />
              </button>
              <span aria-live="polite" className="min-w-8 text-center">
                {page + 1}/{sources.length}
              </span>
              <button
                type="button"
                aria-label="Next source"
                disabled={page === sources.length - 1}
                onClick={() => setPage((value) => Math.min(sources.length - 1, value + 1))}
                className={slots.cardPagerButton()}
              >
                <ChevronGlyph />
              </button>
            </div>
          ) : null}
          {current.url ? (
            <a {...linkOf(current)} className={slots.cardOpen()}>
              Open source
              <OutGlyph />
            </a>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

export interface CitationsCitationProps extends Omit<ComponentProps<'a'>, 'children'> {
  /** The id, or ids, of the sources for the sentence before it. */
  source?: string | readonly string[];
  /** The sources themselves, where there is no `Citations` round it to find them by id. */
  sources?: readonly CitationSource[];
  /** How long the pointer rests on the chip before the card opens, in ms. Default `350`. */
  delay?: number;
}

/**
 * A chip after a sentence naming where it came from. Pointing at it lights
 * the sentence and opens a card with the passage; with several sources the
 * card pages through them.
 */
function CitationsCitation({ source, sources: given, delay = 350, className, ...props }: CitationsCitationProps) {
  const slots = citationsVariants();
  const citations = useCitations();
  const wanted = source === undefined ? [] : idsOf(source);
  const sources =
    given ??
    wanted.flatMap((id) => {
      const found = citations.sources.find((entry) => entry.id === id);
      return found ? [found] : [];
    });
  const first = sources[0];
  if (!first) return null;
  const ids = sources.map((entry) => entry.id);

  return (
    <PreviewCard.Root onOpenChange={(open) => citations.setLit(open ? ids : [])}>
      <PreviewCard.Trigger
        delay={delay}
        closeDelay={150}
        {...linkOf(first)}
        data-slot="citations-citation"
        className={slots.citation({ className })}
        onFocus={() => citations.setLit(ids)}
        onBlur={() => citations.setLit([])}
        aria-label={`Source: ${sources.map((entry) => entry.title).join('; ')}`}
        {...props}
      >
        <CitationMark source={first} />
        <span className="truncate">{citationDomain(first) || siteOf(first)}</span>
        {sources.length > 1 ? <span className={slots.citationMore()}>+{sources.length - 1}</span> : null}
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner side="bottom" align="start" sideOffset={8} className="z-50">
          <PreviewCard.Popup data-slot="citations-card" className={slots.card()}>
            <PassageCard sources={sources} />
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}
CitationsCitation.displayName = 'Citations.Citation';

/* -------------------------------------------------------------------------- */
/* Tray                                                                       */
/* -------------------------------------------------------------------------- */

const HEAD = 48;
const ROW = 44;
const MARK = 28;
/** How much of each mark in the pile shows past the one over it. */
const PILE = 17;
const SHOWN = 4;

/** The eased travel of a mark between the pile and its row. Down leads, across follows, so it swings. */
const travel = (index: number, open: boolean, axis: 'x' | 'y'): CSSProperties => ({
  transitionProperty: 'transform',
  transitionDuration: axis === 'y' ? '480ms' : '560ms',
  transitionTimingFunction: axis === 'y' ? 'cubic-bezier(0.32,1.16,0.4,1)' : 'cubic-bezier(0.5,0.05,0.2,1)',
  transitionDelay: `${open ? index * 28 : Math.max(0, 3 - index) * 18}ms`,
});

export interface CitationsTrayProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The line at its start: "Sources", "Taken from". */
  children?: ReactNode;
  /** Whether it has risen, when the caller holds it. */
  open?: boolean;
  /** Whether it starts risen, when the caller does not hold it. Default `false`. */
  defaultOpen?: boolean;
  /** Called when it is pressed, or Escape puts it down. */
  onOpenChange?: (open: boolean) => void;
}

/**
 * A strip at the bubble's foot with the sites' marks piled at its end.
 * Pressed, it rises over the answer and each mark travels to its own row.
 * Put it in `Citations.Bubble`, after the content.
 */
function CitationsTray({
  children = 'Sources',
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  style,
  ...props
}: CitationsTrayProps) {
  const slots = citationsVariants();
  const { sources, counts, setLit } = useCitations();
  const { setTray, pending } = useContext(BubbleContext);
  const tray = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLButtonElement>(null);
  const [inner, setInner] = useState(defaultOpen);
  const open = (openProp ?? inner) && !pending;
  const [box, setBox] = useState({ width: 0, room: 0 });
  // No travel until the first measure, so nothing slides in from a corner on load.
  const [ready, setReady] = useState(false);
  const listId = useId();

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInner(next);
    onOpenChange?.(next);
    if (!next) setLit([]);
  };

  // As tall as the rows need, or as tall as the answer it covers, whichever is more.
  const needed = HEAD + sources.length * ROW + 8;
  const height = open ? Math.max(needed, box.room) : HEAD;

  useIsomorphicLayoutEffect(() => {
    const node = tray.current;
    const bubble = node?.closest<HTMLElement>('[data-slot=citations-bubble]');
    if (!node || !bubble) return;
    const read = () => {
      const content = bubble.querySelector<HTMLElement>('[data-slot=citations-content]');
      setBox({ width: node.clientWidth, room: (content?.offsetHeight ?? 0) + HEAD });
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(node);
    const content = bubble.querySelector('[data-slot=citations-content]');
    if (content) observer.observe(content);
    const frame = requestAnimationFrame(() => setReady(true));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  useIsomorphicLayoutEffect(() => {
    setTray({ foot: HEAD, open, height: needed });
    return () => setTray(null);
  }, [open, needed, setTray]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    setOpen(false);
    head.current?.focus();
  };

  const shown = Math.min(SHOWN, sources.length);
  const more = sources.length - shown;
  // Where the pile ends: before the chevron, and before the count of the ones not in it.
  const pileEnd = box.width - 10 - 28 - 10 - (more > 0 ? 26 : 0);

  return (
    <div
      ref={tray}
      data-slot="citations-tray"
      data-open={open ? '' : undefined}
      className={slots.tray({ className: ['group/tray', className] })}
      style={{ height, ...style }}
      onKeyDown={onKeyDown}
      {...props}
    >
      <button
        ref={head}
        type="button"
        disabled={pending}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
        className={slots.trayHead()}
      >
        <span className={slots.trayLabel()}>{children}</span>
        <span className="sr-only">
          {sources.length === 1 ? '1 source' : `${sources.length} sources`}
          {sources.length > 0 ? `: ${sources.map(siteOf).join(', ')}` : ''}
        </span>
        <span aria-hidden="true" className={slots.trayChevron()}>
          <svg viewBox="0 0 24 24" {...STROKE} className={open ? 'rotate-180' : undefined}>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>
      {more > 0 && !pending ? (
        <span
          aria-hidden="true"
          className={slots.trayMore({ className: open ? 'opacity-0' : undefined })}
          style={{ insetInlineEnd: 46 }}
        >
          +{more}
        </span>
      ) : null}

      {box.width > 0
        ? sources.map((source, index) => {
            const piled = Math.min(index, shown - 1);
            const x = open ? 18 : pileEnd - MARK - (shown - 1 - piled) * PILE;
            const y = open ? HEAD + index * ROW + (ROW - MARK) / 2 : (HEAD - MARK) / 2;
            const hidden = pending || (!open && index >= shown);
            return (
              <span
                key={source.id}
                aria-hidden="true"
                className={slots.flyY()}
                style={{
                  transform: `translateY(${y}px)`,
                  zIndex: 20 + index,
                  ...(ready ? travel(index, open, 'y') : {}),
                }}
              >
                <span
                  className={slots.flyX({ className: 'rtl:[--flip:-1]' })}
                  style={{
                    transform: `translateX(calc(${x}px * var(--flip, 1)))`,
                    ...(ready ? travel(index, open, 'x') : {}),
                  }}
                >
                  <span
                    className={slots.flyMark({
                      className: [
                        hidden && 'scale-50 opacity-0',
                        !open &&
                          !hidden &&
                          'shadow-[0_0_0_2px_var(--background)] dark:shadow-[0_0_0_2px_color-mix(in_oklab,var(--background),white_5%)]',
                      ],
                    })}
                  >
                    {glyphOf(source)}
                  </span>
                </span>
              </span>
            );
          })
        : null}

      <ul id={listId} className={slots.trayList()} inert={!open} onMouseLeave={() => setLit([])}>
        {sources.map((source, index) => (
          <li key={source.id}>
            <a
              {...linkOf(source)}
              tabIndex={source.url ? undefined : 0}
              className={slots.row({ className: open ? undefined : '-translate-x-3 opacity-0 rtl:translate-x-3' })}
              style={{
                transitionDelay: open ? `${300 + index * 35}ms, ${300 + index * 35}ms, ${300 + index * 35}ms` : '0ms',
              }}
            >
              <span className={slots.rowSite()}>{siteOf(source)}</span>
              <span className={slots.rowTitle()}>{source.title}</span>
              {counts[source.id] ? (
                <span className={slots.rowEnd()}>
                  {counts[source.id]}
                  <span className="sr-only"> {counts[source.id] === 1 ? 'sentence' : 'sentences'}</span>
                </span>
              ) : null}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
CitationsTray.displayName = 'Citations.Tray';

/* -------------------------------------------------------------------------- */
/* Dock                                                                       */
/* -------------------------------------------------------------------------- */

export interface CitationsDockProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What a screen reader calls the row. Default "Sources". */
  label?: string;
}

/**
 * The marks in a pill on the bubble's lower edge. They sit piled until the
 * pointer or focus comes to them, then fan out, the one pointed at lifting
 * with its neighbours, and each opens the passage it backs.
 */
function CitationsDock({ label = 'Sources', className, ...props }: CitationsDockProps) {
  const slots = citationsVariants();
  const { sources, setLit } = useCitations();
  const [fanned, setFanned] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(leaving.current), []);
  // Touch has no hover: a first press fans the row out, and the next opens a mark.
  const touched = useRef(false);

  const open = () => {
    clearTimeout(leaving.current);
    setFanned(true);
  };
  const close = () => {
    clearTimeout(leaving.current);
    leaving.current = setTimeout(() => {
      setFanned(false);
      setAt(null);
    }, 260);
  };

  return (
    <div data-slot="citations-dock" className={slots.dock({ className })} {...props}>
      <ul
        aria-label={label}
        className={slots.dockBar()}
        onPointerEnter={(event) => event.pointerType === 'mouse' && open()}
        onPointerLeave={(event) => event.pointerType === 'mouse' && close()}
        onFocus={open}
        onBlur={close}
        onPointerDown={(event) => {
          touched.current = event.pointerType !== 'mouse' && !fanned;
          if (touched.current) open();
        }}
        onClickCapture={(event) => {
          if (!touched.current) return;
          touched.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {sources.map((source, index) => {
          const away = at === null ? 9 : Math.abs(at - index);
          const lift = away === 0 ? 1.34 : away === 1 ? 1.12 : 1;
          return (
            <li key={source.id} className="h-full">
              <PreviewCard.Root
                onOpenChange={(shown) => {
                  setLit(shown ? [source.id] : []);
                  if (shown) open();
                }}
              >
                <PreviewCard.Trigger
                  delay={180}
                  closeDelay={120}
                  {...linkOf(source)}
                  aria-label={`${siteOf(source)}: ${source.title}`}
                  className={slots.dockItem()}
                  style={{ marginInlineStart: index === 0 ? 0 : fanned ? 8 : -10, zIndex: index }}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== 'mouse') return;
                    setAt(index);
                    setLit([source.id]);
                  }}
                  onPointerLeave={() => {
                    setAt(null);
                    setLit([]);
                  }}
                  onFocus={() => {
                    setAt(index);
                    setLit([source.id]);
                  }}
                  onBlur={() => {
                    setAt(null);
                    setLit([]);
                  }}
                >
                  <span
                    className={slots.dockMark()}
                    style={{ scale: String(lift), translate: `0 ${away === 0 ? -3 : away === 1 ? -1 : 0}px` }}
                  >
                    {glyphOf(source)}
                  </span>
                </PreviewCard.Trigger>
                <PreviewCard.Portal>
                  <PreviewCard.Positioner side="bottom" sideOffset={16} collisionPadding={8} className="z-50">
                    <PreviewCard.Popup data-slot="citations-card" className={slots.card()}>
                      <PassageCard sources={[source]} />
                    </PreviewCard.Popup>
                  </PreviewCard.Positioner>
                </PreviewCard.Portal>
              </PreviewCard.Root>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
CitationsDock.displayName = 'Citations.Dock';

/* -------------------------------------------------------------------------- */
/* Flip                                                                       */
/* -------------------------------------------------------------------------- */

export interface CitationsFlipProps extends ComponentProps<'div'> {
  /** Whether the sources are showing, when the caller holds it. */
  flipped?: boolean;
  /** Whether they show to begin with, when the caller does not hold it. Default `false`. */
  defaultFlipped?: boolean;
  /** Called when the bubble is turned over. */
  onFlippedChange?: (flipped: boolean) => void;
  /** The line beside the marks. Default "Where this comes from". */
  label?: ReactNode;
  /** The line on the back's way back. Default "Back to the answer". */
  backLabel?: ReactNode;
}

/**
 * A bubble with two sides: the answer, and its sources numbered. It stands in
 * for `Citations.Bubble`, and takes the `Citations.Content` as its child.
 */
function CitationsFlip({
  flipped: flippedProp,
  defaultFlipped = false,
  onFlippedChange,
  label = 'Where this comes from',
  backLabel = 'Back to the answer',
  className,
  children,
  ...props
}: CitationsFlipProps) {
  const slots = citationsVariants();
  const { sources, setLit } = useCitations();
  const [inner, setInner] = useState(defaultFlipped);
  const flipped = flippedProp ?? inner;
  const front = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const turn = (next: boolean) => {
    if (flippedProp === undefined) setInner(next);
    onFlippedChange?.(next);
    setLit([]);
    // Focus goes with the reader to the side they turned to, once that side takes it.
    requestAnimationFrame(() => (next ? back : front).current?.focus({ preventScroll: true }));
  };
  return (
    <div
      data-slot="citations-flip"
      data-flipped={flipped ? '' : undefined}
      className={slots.flip({ className })}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && flipped) turn(false);
      }}
      {...props}
    >
      <div className={slots.flipCard()} style={{ transform: `rotateY(${flipped ? -180 : 0}deg)` }}>
        <div inert={flipped} className={slots.bubble({ className: slots.flipFace() })}>
          {children}
          <button ref={front} type="button" className={slots.flipFoot()} onClick={() => turn(true)}>
            <span className="min-w-0 truncate">{label}</span>
            <span aria-hidden="true" className={slots.flipMarks()}>
              {sources.slice(0, SHOWN).map((source) => (
                <span key={source.id} className={slots.flipMark()}>
                  {glyphOf(source)}
                </span>
              ))}
            </span>
            <TurnGlyph />
          </button>
        </div>
        <div inert={!flipped} className={slots.bubble({ className: [slots.flipFace(), slots.flipBack()] })}>
          <ol className={slots.flipList()}>
            {sources.map((source) => (
              <li key={source.id}>
                <a {...linkOf(source)} tabIndex={source.url ? undefined : 0} className={slots.flipRow()}>
                  <span aria-hidden="true" className={slots.flipMark({ className: 'ring-0 size-8 dark:ring-0' })}>
                    {glyphOf(source)}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{source.title}</span>
                    <span className="truncate text-xs text-muted-foreground">{siteOf(source)}</span>
                  </span>
                  {source.url ? <OutGlyph /> : null}
                </a>
              </li>
            ))}
          </ol>
          <button ref={back} type="button" className={slots.flipFoot()} onClick={() => turn(false)}>
            <span className="min-w-0 flex-1 truncate">{backLabel}</span>
            <TurnGlyph />
          </button>
        </div>
      </div>
    </div>
  );
}
CitationsFlip.displayName = 'Citations.Flip';

function TurnGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...STROKE}>
      <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Margin                                                                     */
/* -------------------------------------------------------------------------- */

const NOTE_WIDTH = 208;
/** The narrowest the whole can be with its notes beside it. */
const BESIDE = 560;

export interface CitationsMarginProps extends ComponentProps<'div'> {}

/**
 * The answer with a note beside each sentence that has a source, joined to it
 * by a hairline. Without the room for that, the notes go under it. It stands
 * in for `Citations.Bubble`, and takes the `Citations.Content` as its child.
 */
function CitationsMargin({ className, children, ...props }: CitationsMarginProps) {
  const slots = citationsVariants();
  const { sources, lit, setLit } = useCitations();
  const root = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const notes = useRef(new Map<string, HTMLElement>());
  const [layout, setLayout] = useState<{
    beside: boolean;
    width: number;
    height: number;
    places: Record<string, { top: number; from: { x: number; y: number }; to: number }>;
  }>({ beside: false, width: 0, height: 0, places: {} });

  const key = sources.map((source) => source.id).join(' ');
  useIsomorphicLayoutEffect(() => {
    const node = root.current;
    const text = bubble.current;
    if (!node || !text) return;
    const read = () => {
      const width = node.clientWidth;
      const beside = width >= BESIDE;
      const origin = node.getBoundingClientRect();
      const edge = text.getBoundingClientRect();
      const wanted = key.split(' ').flatMap((id) => {
        const cite = [...text.querySelectorAll<HTMLElement>('[data-slot=citations-cite]')].find((each) =>
          (each.dataset.source ?? '').split(' ').includes(id)
        );
        // The line the sentence ends on, which is where its hairline leaves from.
        const rects = cite ? cite.getClientRects() : null;
        const line = rects?.[rects.length - 1];
        const note = notes.current.get(id);
        if (!line || !note) return [];
        return [
          { id, y: line.top + line.height / 2 - origin.top, x: line.right - origin.left, tall: note.offsetHeight },
        ];
      });
      wanted.sort((a, b) => a.y - b.y);
      const places: (typeof layout)['places'] = {};
      let free = 0;
      for (const each of wanted) {
        const top = Math.max(free, each.y - 20);
        places[each.id] = { top, from: { x: edge.right - origin.left, y: each.y }, to: top + 20 };
        free = top + each.tall + 6;
      }
      setLayout({ beside, width, height: free, places });
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(node);
    observer.observe(text);
    const content = text.querySelector('[data-slot=citations-content]');
    if (content) observer.observe(content);
    for (const note of notes.current.values()) observer.observe(note);
    return () => observer.disconnect();
  }, [key, layout.beside]);

  const { beside } = layout;
  return (
    <div
      ref={root}
      data-slot="citations-margin"
      data-beside={beside ? '' : undefined}
      className={slots.margin({ className })}
      style={beside ? { minHeight: layout.height } : undefined}
      {...props}
    >
      <div ref={bubble} className={slots.bubble()} style={beside ? { marginInlineEnd: NOTE_WIDTH + 28 } : undefined}>
        {children}
      </div>
      {beside ? (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full overflow-visible rtl:-scale-x-100"
        >
          {sources.map((source) => {
            const place = layout.places[source.id];
            if (!place) return null;
            const x1 = layout.width - NOTE_WIDTH - 28;
            const x2 = layout.width - NOTE_WIDTH + 2;
            const on = lit.includes(source.id);
            const middle = (x1 + x2) / 2;
            return (
              <path
                key={source.id}
                d={`M${x1 - 9} ${place.from.y}H${x1}C${middle} ${place.from.y} ${middle} ${place.to} ${x2} ${place.to}`}
                fill="none"
                stroke="currentColor"
                strokeWidth={on ? 1.5 : 1}
                strokeLinecap="round"
                className={['transition-colors duration-200', on ? 'text-info' : 'text-foreground/20'].join(' ')}
              />
            );
          })}
        </svg>
      ) : null}
      <ol className={beside ? undefined : 'mt-2 grid gap-1 sm:grid-cols-2'}>
        {sources.map((source) => (
          <li
            key={source.id}
            ref={(node) => {
              if (node) notes.current.set(source.id, node);
              else notes.current.delete(source.id);
            }}
            className={beside ? 'absolute end-0' : undefined}
            style={
              beside
                ? {
                    width: NOTE_WIDTH,
                    top: layout.places[source.id]?.top ?? 0,
                    visibility: layout.places[source.id] ? undefined : 'hidden',
                  }
                : undefined
            }
          >
            <a
              {...linkOf(source)}
              tabIndex={source.url ? undefined : 0}
              data-lit={lit.includes(source.id) ? '' : undefined}
              className={slots.note()}
              onPointerEnter={() => setLit([source.id])}
              onPointerLeave={() => setLit([])}
              onFocus={() => setLit([source.id])}
              onBlur={() => setLit([])}
            >
              <span className={slots.noteHead()}>
                <CitationMark source={source} className="size-5" />
                <span className="truncate">{siteOf(source)}</span>
              </span>
              <span className={slots.noteText()}>{source.quote ?? source.title}</span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
CitationsMargin.displayName = 'Citations.Margin';

export const Citations = Object.assign(CitationsRoot, {
  Status: CitationsStatus,
  Bubble: CitationsBubble,
  Content: CitationsContent,
  Cite: CitationsCite,
  Citation: CitationsCitation,
  Tray: CitationsTray,
  Dock: CitationsDock,
  Flip: CitationsFlip,
  Margin: CitationsMargin,
});

export {
  CitationsStatus,
  CitationsBubble,
  CitationsContent,
  CitationsCite,
  CitationsCitation,
  CitationsTray,
  CitationsDock,
  CitationsFlip,
  CitationsMargin,
};
