/**
 * Micro — a small status pill that stays on screen while a task runs, and
 * opens in place to show its details and an action.
 *
 * ```tsx
 * <Micro expanded={expanded} onExpandedChange={setExpanded} tone="info">
 *   <Micro.Summary icon={<UploadIcon />} label="Sending report" detail="68%" />
 *   <Micro.Content>
 *     <Micro.Progress value={68} />
 *     <Micro.Description>3 of 5 photos sent</Micro.Description>
 *     <Micro.Actions>
 *       <Micro.Action onPress={openReport}>View report</Micro.Action>
 *     </Micro.Actions>
 *   </Micro.Content>
 * </Micro>
 * ```
 *
 * ## One pill per task
 *
 * A toast is raised once and leaves on its own. Micro is for work whose state
 * keeps changing: an upload, a queue waiting for a connection, a send that
 * failed. The app keeps one Micro mounted for the task and changes its
 * summary as the task moves, so the reader sees one pill update rather than
 * a stack of messages. The app decides when it shows, through `visible`.
 *
 * ## Collapsed and expanded
 *
 * Collapsed, it is the summary row alone, sized to its content and centred.
 * Pressing it opens the pill to the width of the screen and shows
 * `Micro.Content` under the summary; pressing the summary again closes it.
 * The pill springs between the two sizes on the UI thread, and the content
 * fades rather than moving, so the summary stays where the finger is.
 *
 * ## Where it sits
 *
 * By default it floats over the screen in a portal, at the top or bottom
 * inside the safe area, and takes touches only where it is drawn. Pass
 * `floating={false}` to lay it out in place instead, in a header or a card.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AccessibilityInfo,
  Pressable,
  View,
  type GestureResponderEvent,
  type ViewProps,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  FadeOutDown,
  FadeOutUp,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tv } from 'tailwind-variants';
import { useCSSVariable } from 'uniwind';
import { Portal } from '../../primitives/portal';
import { Text, type TextProps, textChildren } from '../../primitives/text';
import { IconColorProvider } from '../../icons';
import { cn } from '../../utils/cn';
import { Button, type ButtonProps } from '../button';

export type MicroTone = 'default' | 'info' | 'success' | 'warning' | 'destructive';
export type MicroPlacement = 'top' | 'bottom';

/**
 * The resize between collapsed and expanded. Critically damped enough that
 * the pill does not wobble at full width, quick enough to follow the tap.
 */
const LAYOUT = LinearTransition.springify().damping(22).stiffness(220).mass(0.8);
/** Gap between the pill and the screen edges, on top of the safe-area inset. */
const EDGE_INSET = 12;
const FILL_EASING = Easing.bezier(0.23, 1, 0.32, 1);

const TONE_COLOR_VAR: Record<MicroTone, string> = {
  default: '--color-foreground',
  info: '--color-info-foreground',
  success: '--color-success-foreground',
  warning: '--color-warning-foreground',
  destructive: '--color-destructive-foreground',
};

const microVariants = tv({
  slots: {
    root: 'overflow-hidden rounded-3xl border border-border bg-popover shadow-lg',
    summary: 'h-11 flex-row items-center gap-2.5 px-4',
    icon: 'h-5 w-5 items-center justify-center',
    label: 'shrink text-sm font-medium text-popover-foreground',
    detail: 'ms-auto ps-2 text-sm tabular-nums text-muted-foreground',
    content: 'gap-3 px-4 pb-4 pt-1',
    description: 'text-sm text-muted-foreground',
    progress: 'gap-1.5',
    track: 'h-1.5 overflow-hidden rounded-full bg-muted',
    fill: 'h-full rounded-full',
    actions: 'flex-row gap-2',
  },
  variants: {
    tone: {
      default: { fill: 'bg-primary' },
      info: { fill: 'bg-info' },
      success: { fill: 'bg-success' },
      warning: { fill: 'bg-warning' },
      destructive: { fill: 'bg-destructive' },
    },
  },
  defaultVariants: { tone: 'default' },
});

interface MicroContextValue {
  expanded: boolean;
  setExpanded: (next: boolean) => void;
  tone: MicroTone;
  reducedMotion: boolean;
}

const MicroContext = createContext<MicroContextValue | null>(null);

function useMicro(part: string): MicroContextValue {
  const context = useContext(MicroContext);
  if (!context) throw new Error(`${part} must be inside <Micro>.`);
  return context;
}

export interface MicroProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** Whether it is on screen. It springs in and out as this changes. Default `true`. */
  visible?: boolean;
  /** Whether the details are open, when the app holds it. */
  expanded?: boolean;
  /** Whether the details start open, when the app does not hold it. Default `false`. */
  defaultExpanded?: boolean;
  /** Called with the new state when the summary is pressed or an action closes it. */
  onExpandedChange?: (expanded: boolean) => void;
  /**
   * What the state means: colours the summary's icon and the progress fill.
   * `default` uses the text colour and the primary fill.
   */
  tone?: MicroTone;
  /** The edge it floats at. Ignored when `floating` is `false`. Default `top`. */
  placement?: MicroPlacement;
  /**
   * Float over the screen in a portal, inside the safe area. Pass `false` to
   * lay it out where it is written, such as in a header. Default `true`.
   */
  floating?: boolean;
  /** Extra distance from the edge, in points, on top of the safe area. Default `12`. */
  offset?: number;
  children?: ReactNode;
}

/** The pill. Put one `Micro.Summary` in it, then the `Micro.Content` it opens to. */
function MicroRoot({
  className,
  visible = true,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  tone = 'default',
  placement = 'top',
  floating = true,
  offset = EDGE_INSET,
  style,
  children,
  ...props
}: MicroProps) {
  const reducedMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [inner, setInner] = useState(defaultExpanded);
  const expanded = expandedProp ?? inner;
  const onChangeRef = useRef(onExpandedChange);
  onChangeRef.current = onExpandedChange;

  const setExpanded = useCallback(
    (next: boolean) => {
      if (expandedProp === undefined) setInner(next);
      onChangeRef.current?.(next);
    },
    [expandedProp]
  );

  const context = useMemo<MicroContextValue>(
    () => ({ expanded, setExpanded, tone, reducedMotion }),
    [expanded, setExpanded, tone, reducedMotion]
  );

  const top = placement === 'top';
  const entering = reducedMotion
    ? FadeIn.duration(150)
    : (top ? FadeInUp : FadeInDown).springify().damping(20).stiffness(220);
  const exiting = reducedMotion
    ? FadeOut.duration(120)
    : (top ? FadeOutUp : FadeOutDown).duration(200);

  // The portal stays mounted while the pill comes and goes, so its exit
  // animation has a parent to play in.
  const pill = visible ? (
    <MicroContext.Provider value={context}>
      <Animated.View
        {...props}
        entering={floating ? entering : undefined}
        exiting={floating ? exiting : undefined}
        layout={reducedMotion ? undefined : LAYOUT}
        className={microVariants().root({ className })}
        style={[{ alignSelf: expanded ? 'stretch' : 'center', maxWidth: '100%' }, style]}
      >
        {children}
      </Animated.View>
    </MicroContext.Provider>
  ) : null;

  if (!floating) return pill;

  return (
    <Portal>
      <View
        pointerEvents="box-none"
        className="absolute left-0 right-0"
        style={{
          [top ? 'top' : 'bottom']: (top ? insets.top : insets.bottom) + offset,
          paddingHorizontal: EDGE_INSET,
        }}
      >
        {pill}
      </View>
    </Portal>
  );
}
MicroRoot.displayName = 'Micro';

export interface MicroSummaryProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** A glyph or a spinner at the start. PanelUI icons take the tone's colour. */
  icon?: ReactNode;
  /** What the task is doing now: "Sending report", "Saved on this phone". */
  label?: ReactNode;
  /** A short reading at the end: "68%", "3 left". */
  detail?: ReactNode;
  /**
   * What a screen reader says pressing it does. Defaults to "Shows details"
   * or "Hides details"; pass your own in an app that is not in English.
   */
  accessibilityHint?: string;
  /** Announce a new string `label` to a screen reader as it changes. Default `true`. */
  announce?: boolean;
  /** Replaces the icon, label and detail when none of them fits. */
  children?: ReactNode;
}

/**
 * The row that is the pill when collapsed and its header when expanded.
 * Pressing it opens and closes the details.
 */
function MicroSummary({
  className,
  icon,
  label,
  detail,
  accessibilityHint,
  announce = true,
  children,
  ...props
}: MicroSummaryProps) {
  const { expanded, setExpanded, tone, reducedMotion } = useMicro('Micro.Summary');
  const slots = microVariants();
  const toneColor = useCSSVariable(TONE_COLOR_VAR[tone]);
  const color = typeof toneColor === 'string' ? toneColor : undefined;

  // A pill is glanced at, not read; a screen reader hears a change of state
  // the moment it happens, not only when focus lands on the pill.
  const previous = useRef(label);
  useEffect(() => {
    if (announce && typeof label === 'string' && previous.current !== label) {
      AccessibilityInfo.announceForAccessibility(label);
    }
    previous.current = label;
  }, [announce, label]);

  const text =
    [label, detail].filter((part) => typeof part === 'string' || typeof part === 'number').join(', ') ||
    undefined;

  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityState={{ expanded }}
      accessibilityHint={accessibilityHint ?? (expanded ? 'Hides details' : 'Shows details')}
      onPress={() => setExpanded(!expanded)}
      className={slots.summary({ className })}
    >
      <Animated.View
        layout={reducedMotion ? undefined : LAYOUT}
        className="grow flex-row items-center gap-2.5"
      >
        {children ?? (
          <>
            {icon != null ? (
              <IconColorProvider color={color}>
                <View className={slots.icon()}>{icon}</View>
              </IconColorProvider>
            ) : null}
            {label != null ? (
              <Text numberOfLines={1} className={slots.label()}>
                {label}
              </Text>
            ) : null}
            {detail != null ? (
              <Text numberOfLines={1} className={slots.detail()}>
                {detail}
              </Text>
            ) : null}
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}
MicroSummary.displayName = 'Micro.Summary';

export interface MicroContentProps extends ViewProps {
  className?: string;
  children?: ReactNode;
}

/** What shows under the summary while expanded. Mounted only while it is open. */
function MicroContent({ className, children, ...props }: MicroContentProps) {
  const { expanded, reducedMotion } = useMicro('Micro.Content');
  if (!expanded) return null;
  return (
    <Animated.View
      {...props}
      entering={FadeIn.duration(reducedMotion ? 120 : 220).delay(reducedMotion ? 0 : 60)}
      exiting={FadeOut.duration(120)}
      className={microVariants().content({ className })}
    >
      {textChildren(children, (value) => (
        <Text className={microVariants().description()}>{value}</Text>
      ))}
    </Animated.View>
  );
}
MicroContent.displayName = 'Micro.Content';

/** A muted line of detail: "3 of 5 photos sent · 2.4 MB left". */
function MicroDescription({ className, ...props }: TextProps) {
  return <Text className={cn(microVariants().description(), className)} {...props} />;
}
MicroDescription.displayName = 'Micro.Description';

export interface MicroProgressProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** How much is done, from `0` to `max`. */
  value: number;
  /** What `value` counts up to. Default `100`. */
  max?: number;
  /** What a screen reader calls it. Default "Progress". */
  accessibilityLabel?: string;
}

/** A thin bar that fills in the pill's tone as `value` grows. */
function MicroProgress({
  className,
  value,
  max = 100,
  accessibilityLabel = 'Progress',
  ...props
}: MicroProgressProps) {
  const { tone, reducedMotion } = useMicro('Micro.Progress');
  const slots = microVariants({ tone });
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const fill = useSharedValue(share);

  useEffect(() => {
    fill.value = reducedMotion ? share : withTiming(share, { duration: 400, easing: FILL_EASING });
  }, [fill, share, reducedMotion]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));

  return (
    <View
      {...props}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max, now: Math.min(max, Math.max(0, value)) }}
      className={slots.progress({ className })}
    >
      <View className={slots.track()}>
        <Animated.View className={slots.fill()} style={fillStyle} />
      </View>
    </View>
  );
}
MicroProgress.displayName = 'Micro.Progress';

export interface MicroActionsProps extends ViewProps {
  className?: string;
  children?: ReactNode;
}

/** A row of `Micro.Action`s, side by side. */
function MicroActions({ className, ...props }: MicroActionsProps) {
  return <View className={microVariants().actions({ className })} {...props} />;
}
MicroActions.displayName = 'Micro.Actions';

export interface MicroActionProps extends ButtonProps {
  /** Close the details after the press, so the reader can carry on. Default `true`. */
  collapse?: boolean;
}

/** A button for what to do about the task: Retry, View details. */
function MicroAction({
  variant = 'secondary',
  size = 'sm',
  collapse = true,
  className,
  onPress,
  ...props
}: MicroActionProps) {
  const { setExpanded } = useMicro('Micro.Action');
  return (
    <Button
      variant={variant}
      size={size}
      className={cn('flex-1', className)}
      onPress={(event: GestureResponderEvent) => {
        onPress?.(event);
        if (collapse) setExpanded(false);
      }}
      {...props}
    />
  );
}
MicroAction.displayName = 'Micro.Action';

export const Micro = Object.assign(MicroRoot, {
  Summary: MicroSummary,
  Content: MicroContent,
  Description: MicroDescription,
  Progress: MicroProgress,
  Actions: MicroActions,
  Action: MicroAction,
});

export {
  MicroSummary,
  MicroContent,
  MicroDescription,
  MicroProgress,
  MicroActions,
  MicroAction,
};
