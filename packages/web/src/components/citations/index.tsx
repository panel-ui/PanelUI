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
 * ## Written as it arrives
 *
 * `stream` on the content brings the answer in a word at a time, the way a
 * model writes it. What shows the sources waits for the last word: nothing is
 * offered to be checked before it has been said.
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
  Children,
  cloneElement,
  createContext,
  isValidElement,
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
  type ReactElement,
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
    root: 'group/citations relative flex w-full min-w-0 flex-col text-foreground',
    // Folds away when it is done with, so what is under it closes up instead of jumping.
    statusFold:
      'grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.2,0,0,1)] data-closed:grid-rows-[0fr] data-closed:opacity-0 motion-reduce:transition-none',
    status: 'mb-2.5 ms-1',
    // The bubble. In dark it is set into the page, so the tray on it reads as raised.
    bubble: [
      'relative isolate min-w-0 rounded-[1.75rem] bg-muted p-2 dark:bg-[color-mix(in_oklab,var(--background),black_42%)]',
      'ring-1 ring-foreground/[0.04] dark:ring-foreground/[0.06]',
      'transition-[min-height,padding,opacity,translate] duration-300 ease-[cubic-bezier(0.25,0.9,0.25,1)] starting:translate-y-1.5 starting:opacity-0 motion-reduce:transition-none',
    ],
    contentBox:
      'min-w-0 overflow-hidden transition-[height,opacity] duration-200 ease-out motion-reduce:transition-none',
    word: 'transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none',
    content: [
      'min-w-0 px-4 pt-3.5 pb-4 text-[0.9375rem] leading-7 [overflow-wrap:anywhere]',
      '[&_p]:my-3 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_strong]:font-semibold',
      '[&_ul]:my-3 [&_ul]:list-disc [&_ul]:ps-5 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:ps-5 [&_li]:my-1 [&_li::marker]:text-muted-foreground',
      '[&_a:not([data-slot])]:underline [&_a:not([data-slot])]:underline-offset-4',
      '[&_:not(pre)>code]:rounded-md [&_:not(pre)>code]:bg-foreground/[0.07] [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[0.8125rem]',
    ],
    // The lit sentence: a wash, carried across lines.
    cite: [
      'rounded-[4px] [box-decoration-break:clone] transition-[background-color,color] duration-100 motion-reduce:transition-none',
      'data-lit:bg-info/14 data-lit:text-foreground',
    ],
    citation: [
      'relative -top-px mx-0.5 inline-flex h-5 max-w-40 cursor-pointer items-center gap-1 rounded-full bg-foreground/[0.07] ps-0.5 pe-1.5 align-middle',
      'text-[0.6875rem] font-medium leading-none text-muted-foreground no-underline outline-none',
      'transition-[background-color,color,opacity,scale] duration-150 hover:bg-foreground/[0.13] hover:text-foreground data-popup-open:bg-foreground/[0.13] data-popup-open:text-foreground',
      'focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none starting:scale-90 starting:opacity-0',
    ],
    citationMore: 'shrink-0 whitespace-nowrap text-muted-foreground/70 tabular-nums',
    mark: [
      'inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[0.5625rem] font-semibold uppercase leading-none',
      '[&>img]:size-full [&>img]:rounded-full [&>img]:object-cover [&>svg]:size-full [&>svg]:rounded-full',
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
      'transition-[height,opacity] duration-[420ms] ease-[cubic-bezier(0.25,0.9,0.25,1)] motion-reduce:transition-none',
    ],
    trayHead: [
      'absolute inset-x-0 top-0 z-10 flex h-12 w-full cursor-pointer items-center gap-2 ps-4 pe-2.5 text-start text-sm text-foreground outline-none',
      'rounded-[inherit] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
    ],
    trayLabel: 'min-w-0 flex-1 truncate',
    trayMore:
      'absolute top-0 flex h-12 items-center text-xs tabular-nums text-muted-foreground transition-opacity duration-200 motion-reduce:transition-none',
    trayChevron: [
      'ms-auto flex size-7 shrink-0 items-center justify-center rounded-full border border-foreground/15 text-muted-foreground transition-[color,border-color] duration-75',
      'group-hover/tray:border-foreground/30 group-hover/tray:text-foreground [&_svg]:size-3.5 [&_svg]:transition-transform [&_svg]:duration-[420ms] [&_svg]:ease-[cubic-bezier(0.32,1.16,0.4,1)] motion-reduce:[&_svg]:transition-none',
    ],
    trayScroll:
      'absolute inset-x-0 bottom-0 top-12 overflow-x-hidden overflow-y-auto overscroll-contain px-2 pb-2 [scrollbar-color:color-mix(in_oklab,var(--foreground)_22%,transparent)_transparent] [scrollbar-width:thin]',
    trayList: 'flex flex-col',
    // Comes in with its mark. Kept apart from the row, whose hover must not wait for it.
    rowIn: 'transition-[opacity,translate] duration-200 motion-reduce:transition-none',
    flyLayer: 'pointer-events-none absolute inset-0 z-20',
    row: [
      'flex h-11 min-w-0 items-center gap-2 rounded-2xl ps-12 pe-3 text-sm text-foreground no-underline outline-none',
      'transition-colors duration-75 hover:bg-foreground/[0.05] focus-visible:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-ring/60',
    ],
    rowSite: 'shrink-0',
    rowTitle: 'min-w-0 truncate text-muted-foreground',
    rowEnd: 'ms-auto shrink-0 ps-2 tabular-nums text-muted-foreground',
    // Two layers, so a mark's travel across and its travel down can be eased apart and it swings into its row.
    flyY: 'pointer-events-none absolute start-0 top-0 z-20 motion-reduce:transition-none',
    flyX: 'block motion-reduce:transition-none',
    flyMark:
      'flex size-7 items-center justify-center rounded-full text-xs font-semibold uppercase transition-[opacity,scale,box-shadow] duration-300 starting:scale-0 starting:opacity-0 motion-reduce:transition-none [&>img]:size-full [&>img]:rounded-full [&>img]:object-cover [&>svg]:size-full [&>svg]:rounded-full',

    dock: 'relative z-10 -mt-6 flex justify-center transition-[opacity,translate] duration-300 ease-out data-waiting:translate-y-1.5 data-waiting:opacity-0 motion-reduce:transition-none',
    dockBar: [
      'flex h-11 items-center rounded-full bg-background px-1.5 shadow-[0_6px_20px_-8px_rgb(0_0_0/0.25)] ring-1 ring-foreground/[0.07]',
      'dark:bg-[color-mix(in_oklab,var(--background),white_7%)] dark:ring-foreground/10',
    ],
    dockItem:
      'group/dock relative flex h-full origin-bottom cursor-pointer items-center rounded-full no-underline outline-none transition-[margin] duration-[420ms] ease-[cubic-bezier(0.32,1.2,0.4,1)] motion-reduce:transition-none',
    dockMark: [
      'flex size-7 items-center justify-center rounded-full text-xs font-semibold uppercase ring-[1.5px] ring-background dark:ring-[color-mix(in_oklab,var(--background),white_7%)]',
      'transition-[width,height,translate] duration-150 ease-out group-focus-visible/dock:ring-ring motion-reduce:transition-none [&>img]:size-full [&>img]:rounded-full [&>img]:object-cover [&>svg]:size-full [&>svg]:rounded-full',
    ],
    dockCount: 'px-2 text-xs font-medium tabular-nums text-muted-foreground',

    flip: '[perspective:1600px]',
    flipCard:
      'relative grid transition-transform duration-[700ms] ease-[cubic-bezier(0.3,1.08,0.4,1)] [transform-style:preserve-3d] motion-reduce:transition-none',
    flipFace: 'col-start-1 row-start-1 flex flex-col [backface-visibility:hidden]',
    // As tall as the front, whatever it holds, which scrolls.
    flipBack: 'absolute inset-0 rotate-y-180',
    flipFold:
      'grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.25,0.9,0.25,1)] data-waiting:grid-rows-[0fr] data-waiting:opacity-0 motion-reduce:transition-none',
    flipFoot: [
      'flex h-12 w-full shrink-0 cursor-pointer items-center gap-3 rounded-[1.375rem] bg-background ps-4 pe-3 text-start text-sm outline-none transition-colors duration-75 hover:bg-background/70 focus-visible:ring-2 focus-visible:ring-ring',
      'ring-1 ring-foreground/[0.05] dark:bg-[color-mix(in_oklab,var(--background),white_5%)] dark:hover:bg-[color-mix(in_oklab,var(--background),white_8%)] [&>svg]:size-4 [&>svg]:text-muted-foreground',
    ],
    flipMarks: 'ms-auto flex -space-x-1',
    flipMark:
      'flex size-7 items-center justify-center rounded-full text-xs font-semibold uppercase ring-[1.5px] ring-background dark:ring-[color-mix(in_oklab,var(--background),white_5%)] [&>img]:size-full [&>img]:rounded-full [&>img]:object-cover [&>svg]:size-full [&>svg]:rounded-full',
    flipList:
      'flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-1 pt-1 pb-2 [scrollbar-color:color-mix(in_oklab,var(--foreground)_22%,transparent)_transparent] [scrollbar-width:thin]',
    flipRow: [
      'grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-[1.25rem] px-3 py-2 text-sm text-foreground no-underline outline-none',
      'transition-colors duration-75 hover:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-ring/60 [&>svg]:size-3.5 [&>svg]:text-muted-foreground',
    ],

    margin: 'relative',
    noteIn:
      'transition-opacity duration-300 data-waiting:pointer-events-none data-waiting:opacity-0 motion-reduce:transition-none',
    note: [
      'flex w-full flex-col gap-1 rounded-2xl px-3 py-2 text-xs text-muted-foreground no-underline outline-none',
      'transition-colors duration-75 hover:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-ring/60 data-lit:bg-foreground/[0.05] motion-reduce:transition-none',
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
/** The site's mark, or its first letter on a disc of the text's colour. */
const glyphOf = (source: CitationSource) =>
  source.icon ?? (
    <span className="flex size-full items-center justify-center rounded-full bg-foreground text-background">
      {siteOf(source).charAt(0)}
    </span>
  );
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
  /** Whether the answer is still arriving. */
  writing: boolean;
  setWriting: (writing: boolean) => void;
}

const NOTHING: CitationsContextValue = {
  sources: [],
  lit: [],
  setLit: () => {},
  counts: {},
  register: () => () => {},
  writing: false,
  setWriting: () => {},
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
  const [lit, setLitState] = useState<readonly string[]>([]);
  const [writing, setWriting] = useState(false);
  // Leaving a sentence when nothing is lit changes nothing, and renders nothing.
  const setLit = useCallback(
    (ids: readonly string[]) =>
      setLitState((was) => (was.length === ids.length && was.every((id, index) => id === ids[index]) ? was : ids)),
    []
  );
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
  const value = useMemo(
    () => ({ sources, lit, setLit, counts, register, writing, setWriting }),
    [sources, lit, setLit, counts, register, writing]
  );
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
  /** Whether it is there. Turn it off when the answer starts, and it folds away. Default `true`. */
  open?: boolean;
  /** What is being done, in words. */
  children?: string;
}

/** What is being done about the answer, as a thinking orb and a line, until there is one. */
function CitationsStatus({
  state = 'searching',
  size = 26,
  open = true,
  className,
  children,
  ...props
}: CitationsStatusProps) {
  const slots = citationsVariants();
  const [present, setPresent] = useState(open);
  useEffect(() => {
    if (open) {
      setPresent(true);
      return;
    }
    const timer = setTimeout(() => setPresent(false), 320);
    return () => clearTimeout(timer);
  }, [open]);
  if (!open && !present) return null;
  return (
    <div data-closed={open ? undefined : ''} className={slots.statusFold()}>
      <div className="min-h-0 overflow-hidden">
        <ThinkingOrbs
          data-slot="citations-status"
          state={state}
          size={size}
          className={slots.status({ className })}
          {...props}
        >
          <ThinkingOrbs.Label>{children}</ThinkingOrbs.Label>
        </ThinkingOrbs>
      </div>
    </div>
  );
}
CitationsStatus.displayName = 'Citations.Status';

export interface CitationsBubbleProps extends ComponentProps<'div'> {}

interface BubbleContextValue {
  /** The tray's, while there is one: the room it keeps at the bubble's foot, and the least the bubble can be. */
  setTray: (tray: { foot: number; open: boolean; least: number } | null) => void;
  covered: boolean;
}

const BubbleContext = createContext<BubbleContextValue>({ setTray: () => {}, covered: false });

/** The surface the answer is on. `Citations.Tray` goes in it, after the content. */
function CitationsBubble({ className, style, children, ...props }: CitationsBubbleProps) {
  const slots = citationsVariants();
  const [tray, setTray] = useState<{ foot: number; open: boolean; least: number } | null>(null);
  const value = useMemo(() => ({ setTray, covered: tray?.open ?? false }), [tray?.open]);
  return (
    <BubbleContext.Provider value={value}>
      <div
        data-slot="citations-bubble"
        className={slots.bubble({ className })}
        style={{
          ...(tray ? { paddingBottom: tray.foot + 8, minHeight: tray.open ? tray.least + 16 : undefined } : {}),
          ...style,
        }}
        {...props}
      >
        {children}
      </div>
    </BubbleContext.Provider>
  );
}
CitationsBubble.displayName = 'Citations.Bubble';

/* Words. An answer is React children, so it is walked rather than split as text. */

const WORDS = /\S+\s*|\s+/g;

/** Shows the first `upTo` words of some children, each in a span that fades in. `seen` counts them as it goes. */
function reveal(node: ReactNode, upTo: number, seen: { words: number }, word: string): ReactNode {
  return Children.map(node, (child): ReactNode => {
    if (typeof child === 'string' || typeof child === 'number') {
      return (String(child).match(WORDS) ?? []).map((text, index) => {
        if (text.trim() === '') return seen.words <= upTo ? text : null;
        seen.words += 1;
        return seen.words <= upTo ? (
          <span key={index} className={word}>
            {text}
          </span>
        ) : null;
      });
    }
    if (!isValidElement(child)) return child;
    const element = child as ReactElement<{ children?: ReactNode }>;
    const before = seen.words;
    if (element.props.children === undefined) return before <= upTo ? element : null;
    const inside = reveal(element.props.children, upTo, seen, word);
    // Nothing in it has been said yet, so neither has it: no empty paragraph, no bullet with no words.
    const said = seen.words === before ? before <= upTo : before < upTo;
    return said ? cloneElement(element, undefined, inside) : null;
  });
}

const countWords = (node: ReactNode) => {
  const seen = { words: 0 };
  reveal(node, 0, seen, '');
  return seen.words;
};

export interface CitationsContentProps extends ComponentProps<'div'> {
  /** Brings the answer in a word at a time. The tray, dock, flip and notes wait for it. Default `false`. */
  stream?: boolean;
  /** About how long each word takes, in ms. Default `55`. */
  wordDelay?: number;
  /** Called when the last word is in. */
  onStreamEnd?: () => void;
}

/** The answer, set as prose, so rendered Markdown can go straight in. */
function CitationsContent({
  stream = false,
  wordDelay = 55,
  onStreamEnd,
  className,
  children,
  render,
  ...props
}: CitationsContentProps & RenderProp<'div'>) {
  const { covered } = useContext(BubbleContext);
  const { setWriting } = useCitations();
  const slots = citationsVariants();
  const [shown, setShown] = useState(0);
  const total = useMemo(() => (stream ? countWords(children) : 0), [stream, children]);
  const writing = stream && shown < total;
  const ended = useRef(onStreamEnd);
  ended.current = onStreamEnd;

  useEffect(() => {
    if (!writing) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(total);
      return;
    }
    // Uneven, as words come from a model: some in a run, some after a breath.
    const beat = wordDelay * (0.45 + (Math.abs(Math.sin(shown * 12.9898) * 43758.5453) % 1.1));
    const timer = setTimeout(() => setShown((count) => count + 1), shown === 0 ? 160 : beat);
    return () => clearTimeout(timer);
  }, [writing, shown, total, wordDelay]);
  useEffect(() => {
    if (stream && total > 0 && shown >= total) ended.current?.();
  }, [stream, shown, total]);
  useIsomorphicLayoutEffect(() => {
    setWriting(writing);
    return () => setWriting(false);
  }, [writing, setWriting]);

  // While it is arriving it is as tall as what has arrived, and grows a line at a time.
  const text = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>(undefined);
  useIsomorphicLayoutEffect(() => {
    const node = text.current;
    if (!node || !writing) return;
    const read = () => setHeight(node.offsetHeight);
    read();
    const observer = new ResizeObserver(read);
    observer.observe(node);
    return () => observer.disconnect();
  }, [writing]);

  const body = useRender({
    defaultTagName: 'div',
    render,
    ref: text,
    props: mergeProps(
      {
        className: slots.content({ className }),
        children: <>{writing ? reveal(children, shown, { words: 0 }, slots.word()) : children}</>,
      },
      props
    ),
  });
  return (
    <div
      data-slot="citations-content"
      aria-busy={writing || undefined}
      inert={covered}
      className={slots.contentBox({ className: covered ? 'opacity-0' : undefined })}
      style={{ height: writing ? height : undefined }}
    >
      {body}
    </div>
  );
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
  /** How long the pointer rests on the chip before the card opens, in ms. Default `120`. */
  delay?: number;
}

/**
 * A chip after a sentence naming where it came from. Pointing at it lights
 * the sentence and opens a card with the passage; with several sources the
 * card pages through them.
 */
function CitationsCitation({ source, sources: given, delay = 120, className, ...props }: CitationsCitationProps) {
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
        closeDelay={80}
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
const PILE = 23;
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
  /** Shows it while the answer is still arriving, for marks that land as they are found. Default `false`. */
  early?: boolean;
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
  early = false,
  className,
  style,
  ...props
}: CitationsTrayProps) {
  const slots = citationsVariants();
  const { sources, counts, setLit, writing } = useCitations();
  const { setTray } = useContext(BubbleContext);
  const waiting = writing && !early;
  const tray = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLButtonElement>(null);
  const [inner, setInner] = useState(defaultOpen);
  const open = (openProp ?? inner) && !waiting;
  const [box, setBox] = useState({ width: 0, room: 0 });
  // No travel until the first measure, so nothing slides in from a corner on load.
  const [ready, setReady] = useState(false);
  const listId = useId();

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInner(next);
    onOpenChange?.(next);
    if (!next) setLit([]);
  };

  // Risen, it is as tall as the answer it covers, and its rows scroll. Over a very short one it takes a row and a half.
  const least = HEAD + ROW * 1.5;
  const height = waiting ? 0 : open ? Math.max(least, box.room) : HEAD;
  const scroller = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const marks = useRef<HTMLDivElement>(null);
  // The marks lie over the rows and not in them, so they are moved with the scroll by hand.
  const onScroll = () => {
    const by = scroller.current?.scrollTop ?? 0;
    if (!marks.current || !layer.current) return;
    marks.current.style.transition = 'none';
    marks.current.style.transform = `translateY(${-by}px)`;
    layer.current.style.clipPath = by > 0 ? `inset(${HEAD}px 0 0 0)` : '';
  };
  useEffect(() => {
    if (open || !marks.current || !layer.current || !scroller.current) return;
    marks.current.style.transition = 'transform 300ms ease';
    marks.current.style.transform = '';
    layer.current.style.clipPath = '';
    scroller.current.scrollTop = 0;
  }, [open]);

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
    setTray({ foot: waiting ? 0 : HEAD, open, least });
    return () => setTray(null);
  }, [open, waiting, least, setTray]);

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
      inert={waiting}
      className={slots.tray({ className: ['group/tray', waiting && 'opacity-0', className] })}
      style={{ height, ...style }}
      onKeyDown={onKeyDown}
      {...props}
    >
      <button
        ref={head}
        type="button"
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
      {more > 0 ? (
        <span
          aria-hidden="true"
          className={slots.trayMore({ className: open ? 'opacity-0' : undefined })}
          style={{ insetInlineEnd: 46 }}
        >
          +{more}
        </span>
      ) : null}

      <div ref={layer} aria-hidden="true" className={slots.flyLayer()}>
        <div ref={marks} className="absolute inset-0">
          {box.width > 0
            ? sources.map((source, index) => {
                const piled = Math.min(index, shown - 1);
                const x = open ? 18 : pileEnd - MARK - (shown - 1 - piled) * PILE;
                const y = open ? HEAD + index * ROW + (ROW - MARK) / 2 : (HEAD - MARK) / 2;
                const hidden = !open && index >= shown;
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
                              'shadow-[0_0_0_1.5px_var(--background)] dark:shadow-[0_0_0_1.5px_color-mix(in_oklab,var(--background),white_5%)]',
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
        </div>
      </div>

      <div ref={scroller} className={slots.trayScroll()} inert={!open} onScroll={onScroll}>
        <ul id={listId} className={slots.trayList()} onMouseLeave={() => setLit([])}>
          {sources.map((source, index) => (
            <li
              key={source.id}
              className={slots.rowIn({ className: open ? undefined : '-translate-x-3 opacity-0 rtl:translate-x-3' })}
              style={{ transitionDelay: open ? `${240 + index * 30}ms` : '0ms' }}
            >
              <a {...linkOf(source)} tabIndex={source.url ? undefined : 0} className={slots.row()}>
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
  const { sources, setLit, writing } = useCitations();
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
    <div
      data-slot="citations-dock"
      data-waiting={writing ? '' : undefined}
      inert={writing}
      className={slots.dock({ className })}
      {...props}
    >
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
          const wide = away === 0 ? 38 : away === 1 ? 32 : MARK;
          return (
            <li key={source.id} className="h-full">
              <PreviewCard.Root
                onOpenChange={(shown) => {
                  setLit(shown ? [source.id] : []);
                  if (shown) open();
                }}
              >
                <PreviewCard.Trigger
                  delay={60}
                  closeDelay={60}
                  {...linkOf(source)}
                  aria-label={`${siteOf(source)}: ${source.title}`}
                  className={slots.dockItem()}
                  style={{ marginInlineStart: index === 0 ? 0 : fanned ? 8 : -4, zIndex: index }}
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
                    style={{ width: wide, height: wide, translate: `0 ${away === 0 ? -6 : away === 1 ? -2 : 0}px` }}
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
  const { sources, setLit, writing } = useCitations();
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
          <div data-waiting={writing ? '' : undefined} inert={writing} className={slots.flipFold()}>
            <div className="-m-px min-h-0 overflow-hidden p-px">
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
          </div>
        </div>
        <div inert={!flipped} className={slots.bubble({ className: [slots.flipFace(), slots.flipBack()] })}>
          <ol className={slots.flipList()}>
            {sources.map((source) => (
              <li key={source.id}>
                <a {...linkOf(source)} tabIndex={source.url ? undefined : 0} className={slots.flipRow()}>
                  <span aria-hidden="true" className={slots.flipMark({ className: 'size-8 ring-0 dark:ring-0' })}>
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
  const { sources, lit, setLit, counts } = useCitations();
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
  // Which sentences are there to be noted yet.
  const said = sources
    .filter((source) => counts[source.id])
    .map((source) => source.id)
    .join(' ');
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
  }, [key, said, layout.beside]);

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
            data-waiting={counts[source.id] ? undefined : ''}
            className={slots.noteIn({ className: beside ? 'absolute end-0' : undefined })}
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
