/**
 * Toast — transient notification.
 *
 * Three ways to raise one, because the right amount of ceremony differs: a
 * bare string, a config object with a title, description and action, or a
 * custom component when none of that fits. The anatomy underneath is the same
 * in all three.
 *
 * The viewport is mounted for you by PanelUIProvider; `useToast()` works
 * anywhere below it.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  AppState,
  Platform,
  View,
  type ViewProps,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  Keyframe,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tv, type VariantProps } from 'tailwind-variants';
import { useCSSVariable } from 'uniwind';
import { Portal } from '../../primitives/portal';
import { Text, type TextProps, textChildren } from '../../primitives/text';
import { cn } from '../../utils/cn';
import { AlertTriangleIcon, CheckCircleIcon, InfoIcon, XIcon } from '../../icons';
import { Button, type ButtonProps } from '../button';
import {
  toast,
  toastStore,
  type ToastHandle,
  type ToastItem,
  type ToastPlacement,
  type ToastVariant,
} from './toast-store';

const SPRING = { damping: 20, stiffness: 260, mass: 0.6 } as const;

/**
 * The deck reshuffling after a dismissal. Slower and softer than the drag's
 * spring: the cards behind are not what the reader is acting on, and a stack
 * that snaps draws the eye to the wrong thing.
 */
const STACK_SPRING = { duration: 350, dampingRatio: 0.9 } as const;
/** Drag distance past which a release dismisses. */
const DISMISS_DISTANCE = 50;
/** Fling speed past which a release dismisses regardless of distance. */
const DISMISS_VELOCITY = 500;
/** How far a toast can be dragged away from its edge before it stops moving. */
const RUBBER_BAND_LIMIT = 40;
/** How far a toast travels on entry. Short, so the spring has little to settle. */
const ENTER_OFFSET = 100;
/** Newest toasts only; older ones fade out rather than stacking off-screen. */
const MAX_VISIBLE = 3;
/** How far each toast behind the front one peeks out. */
const STACK_OFFSET = 10;
/** Scale of the toast one step back in the deck. */
const STACK_SCALE_STEP = 0.97;
/** Gap between the deck and the screen edges, on top of the safe-area inset. */
const EDGE_INSET = 16;

/*
 * Entering and exiting animations.
 *
 * `mass(3)` is doing the important work: a heavy spring settles without the
 * visible overshoot a default-mass one gives. `withInitialValues` keeps
 * opacity at 1 so the toast slides rather than fades, and starts it
 * ENTER_OFFSET px away instead of off-screen.
 */
const enteringTop = FadeInUp.springify()
  .withInitialValues({ opacity: 1, transform: [{ translateY: -ENTER_OFFSET }] })
  .mass(3);

const enteringBottom = FadeInDown.springify()
  .withInitialValues({ opacity: 1, transform: [{ translateY: ENTER_OFFSET }] })
  .mass(3);

/*
 * It leaves the way it arrived, a little quicker.
 *
 * The curve was an ease-*in*, which starts slow — it spends the first frames of
 * the exit barely moving, which is exactly the moment the reader is looking at
 * the thing that just changed. This is the ease-out used everywhere else in the
 * library, and the duration is a fifth under the entrance: the arrival earns
 * the time, the departure does not.
 */
const exitKeyframe = (offset: number) =>
  new Keyframe({
    0: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
    100: {
      opacity: 0,
      transform: [{ translateY: offset }, { scale: 0.97 }],
      easing: Easing.bezier(0.23, 1, 0.32, 1),
    },
  }).duration(240);

const exitingTop = exitKeyframe(-ENTER_OFFSET);
const exitingBottom = exitKeyframe(ENTER_OFFSET);

const toastVariants = tv({
  slots: {
    root: 'w-full flex-row items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-lg',
    indicator: 'pt-px',
    content: 'flex-1 gap-0.5',
    title: 'text-sm font-medium',
    description: 'text-sm text-muted-foreground',
  },
  variants: {
    variant: {
      default: { root: 'border-border bg-popover', title: 'text-popover-foreground' },
      info: { root: 'border-info/32 bg-popover', title: 'text-info-foreground' },
      success: { root: 'border-success/32 bg-popover', title: 'text-success-foreground' },
      warning: { root: 'border-warning/32 bg-popover', title: 'text-warning-foreground' },
      destructive: {
        root: 'border-destructive/32 bg-popover',
        title: 'text-destructive-foreground',
      },
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

const INDICATOR_COLOR_VAR: Record<ToastVariant, string> = {
  default: '--color-muted-foreground',
  info: '--color-info-foreground',
  success: '--color-success-foreground',
  warning: '--color-warning-foreground',
  destructive: '--color-destructive-foreground',
};

const INDICATOR_ICON: Record<ToastVariant, typeof InfoIcon> = {
  default: InfoIcon,
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: AlertTriangleIcon,
  destructive: AlertTriangleIcon,
};

interface ToastContextValue {
  variant: ToastVariant;
  hide: () => void;
}

const ToastContext = createContext<ToastContextValue>({
  variant: 'default',
  hide: () => {},
});

export interface ToastProps extends ViewProps, VariantProps<typeof toastVariants> {
  className?: string;
  /** Called when the close button is pressed or the toast is swiped away. */
  onHide?: () => void;
  children?: ReactNode;
}

/**
 * Presentational toast surface. Render it yourself only for custom toasts —
 * `toast.show(...)` builds one for you from a config object.
 */
const ToastRoot = ({ className, variant = 'default', onHide, children, ...props }: ToastProps) => {
  const context = useMemo<ToastContextValue>(
    () => ({ variant, hide: onHide ?? (() => {}) }),
    [variant, onHide]
  );
  const { root } = toastVariants({ variant });

  return (
    <ToastContext.Provider value={context}>
      <View
        {...props}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        className={root({ className })}
      >
        {textChildren(children)}
      </View>
    </ToastContext.Provider>
  );
};
ToastRoot.displayName = 'Toast';

export interface ToastIndicatorProps extends ViewProps {
  className?: string;
  iconProps?: { size?: number; color?: string };
  children?: ReactNode;
}

const ToastIndicator = ({ className, iconProps, children, ...props }: ToastIndicatorProps) => {
  const { variant } = useContext(ToastContext);
  const { indicator } = toastVariants({ variant });
  const themeColor = useCSSVariable(INDICATOR_COLOR_VAR[variant]);
  const Icon = INDICATOR_ICON[variant];
  const color = iconProps?.color ?? (typeof themeColor === 'string' ? themeColor : undefined);

  return (
    <View className={indicator({ className })} {...props}>
      {children ?? <Icon size={iconProps?.size ?? 18} color={color} />}
    </View>
  );
};
ToastIndicator.displayName = 'Toast.Indicator';

const ToastContent = ({ className, ...props }: ViewProps & { className?: string }) => {
  const { variant } = useContext(ToastContext);
  const { content } = toastVariants({ variant });
  return <View className={content({ className })} {...props} />;
};
ToastContent.displayName = 'Toast.Content';

const ToastTitle = ({ className, ...props }: TextProps) => {
  const { variant } = useContext(ToastContext);
  const { title } = toastVariants({ variant });
  return <Text className={cn(title(), className)} {...props} />;
};
ToastTitle.displayName = 'Toast.Title';

const ToastDescription = ({ className, ...props }: TextProps) => {
  const { variant } = useContext(ToastContext);
  const { description } = toastVariants({ variant });
  return <Text className={cn(description(), className)} {...props} />;
};
ToastDescription.displayName = 'Toast.Description';

/** Trailing action button. Defaults to a subtle variant that reads on the popover surface. */
const ToastAction = ({ variant = 'secondary', size = 'sm', onPress, ...props }: ButtonProps) => {
  const { hide } = useContext(ToastContext);
  return (
    <Button
      variant={variant}
      size={size}
      onPress={(event) => {
        onPress?.(event);
        hide();
      }}
      {...props}
    />
  );
};
ToastAction.displayName = 'Toast.Action';

export interface ToastCloseProps extends Omit<ViewProps, 'accessibilityLabel'> {
  className?: string;
  /**
   * What a screen reader calls the button. Defaults to "Dismiss notification";
   * pass your own in an app that is not in English.
   */
  accessibilityLabel?: string;
}

/*
 * The cross is drawn at 24 points so it stays quiet beside the text, and its
 * target reaches 44 on both axes. Natively that is hit slop. The web ignores
 * hit slop, so there the button itself is 44 and a negative margin gives the
 * room back to the layout.
 */
const CLOSE_SIZE = Platform.OS === 'web' ? '-m-2.5 h-11 w-11' : 'h-6 w-6';
const CLOSE_SLOP = Platform.OS === 'web' ? undefined : 10;

const ToastClose = ({
  className,
  accessibilityLabel = 'Dismiss notification',
  ...props
}: ToastCloseProps) => {
  const { hide } = useContext(ToastContext);
  const color = useCSSVariable('--color-muted-foreground');

  return (
    <View className={cn('pt-px', className)} {...props}>
      <Button
        variant="ghost"
        size="icon"
        accessibilityLabel={accessibilityLabel}
        className={cn(CLOSE_SIZE, 'rounded-full')}
        hitSlop={CLOSE_SLOP}
        onPress={hide}
      >
        <XIcon size={14} color={typeof color === 'string' ? color : undefined} />
      </Button>
    </View>
  );
};
ToastClose.displayName = 'Toast.Close';

export const Toast = Object.assign(ToastRoot, {
  Indicator: ToastIndicator,
  Content: ToastContent,
  Title: ToastTitle,
  Description: ToastDescription,
  Action: ToastAction,
  Close: ToastClose,
});

/* -------------------------------------------------------------------------- */
/* Viewport                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * One queued toast.
 *
 * The entering spring is deliberately heavy (`mass(3)`) and travels only
 * ENTER_OFFSET px rather than the full screen height. A default-mass spring
 * across that distance overshoots visibly — it reads as a bounce, and arrives
 * too fast to follow.
 *
 * Swiping is vertical and direction-aware: dragging toward the screen edge the
 * toast came from dismisses it, dragging the other way rubber-bands against a
 * hard limit.
 */
function ToastSlot({
  item,
  index,
  total,
  frontId,
  heights,
}: {
  item: ToastItem;
  /** Position in the stack; the newest toast is `total - 1`. */
  index: number;
  total: number;
  /** Id of the newest toast — its height sets the size of the whole deck. */
  frontId: string;
  /** Measured natural height per toast id, shared with the UI thread. */
  heights: SharedValue<Record<string, number>>;
}) {
  const placement = item.placement ?? 'bottom';
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const systemReducedMotion = useReducedMotion();
  const reducedMotion = systemReducedMotion || !!item.reduceMotion;
  const hide = useCallback(() => toastStore.hide(item.id), [item.id]);

  // Drop this toast's measurement when it leaves, so the map cannot grow
  // without bound over a long session.
  useEffect(
    () => () => {
      heights.modify((value: Record<string, number>) => {
        'worklet';
        const next = { ...value };
        delete next[item.id];
        return next;
      });
    },
    [heights, item.id]
  );

  /** +1 when a downward drag dismisses (bottom), -1 when an upward one does. */
  const dismissSign = placement === 'top' ? -1 : 1;

  const pan = Gesture.Pan()
    .activeOffsetY([-12, 12])
    .onBegin(() => {
      scale.value = withTiming(0.995, { duration: 120 });
    })
    .onChange((event) => {
      const next = translateY.value + event.changeY;
      // Toward the edge: follow the finger. Away from it: rubber-band, so the
      // toast never detaches from where it belongs.
      translateY.value =
        next * dismissSign > 0
          ? next
          : interpolate(
              Math.abs(next),
              [0, 400],
              [0, RUBBER_BAND_LIMIT],
              Extrapolation.CLAMP
            ) * -dismissSign;
    })
    .onFinalize((event) => {
      scale.value = withTiming(1, { duration: 120 });

      const towardEdge = translateY.value * dismissSign > 0;
      const shouldDismiss =
        towardEdge &&
        (Math.abs(translateY.value) > DISMISS_DISTANCE ||
          Math.abs(event.velocityY) > DISMISS_VELOCITY);

      if (shouldDismiss) {
        // Carry the flick's momentum instead of stopping dead, clamped so it
        // can only continue toward the edge.
        translateY.value = withDecay({
          velocity: event.velocityY * 1.5,
          clamp:
            dismissSign > 0
              ? [0, Number.POSITIVE_INFINITY]
              : [Number.NEGATIVE_INFINITY, 0],
        });
        runOnJS(hide)();
      } else {
        translateY.value = withSpring(0, SPRING);
      }
    });

  /** Older toasts slide away from the edge the stack is pinned to. */
  const stackSign = placement === 'top' ? 1 : -1;

  /**
   * Stack position plus the gesture transform.
   *
   * The whole deck takes the *newest* toast's height so the cards behind read
   * as a uniform stack rather than a ragged pile.
   */
  /*
   * How far back in the deck this toast is: 0 is the front one.
   *
   * Sprung rather than read straight off the props. Position used to be
   * computed from `index` and `total` directly, so dismissing a toast in the
   * middle teleported every card behind it forward a step between two frames.
   * The deck reshuffling is the one moment the stack is worth watching, and it
   * was the one moment it did not move.
   */
  const depth = useDerivedValue(() =>
    reducedMotion ? total - 1 - index : withSpring(total - 1 - index, STACK_SPRING)
  );

  const stackStyle = useAnimatedStyle(() => {
    // Fall back to this toast's own height until the front one is measured.
    const frontHeight = heights.value[frontId] ?? heights.value[item.id];

    // Front sits at 0; each one behind steps back by STACK_OFFSET and shrinks.
    const back = depth.value;
    const offset = interpolate(back, [0, 1], [0, STACK_OFFSET * stackSign], {
      extrapolateLeft: Extrapolation.CLAMP,
    });
    const stackScale = interpolate(back, [0, 1], [1, STACK_SCALE_STEP], {
      extrapolateLeft: Extrapolation.CLAMP,
    });
    // Anything past MAX_VISIBLE fades out rather than piling up forever.
    const opacity = interpolate(
      back,
      [MAX_VISIBLE - 1, MAX_VISIBLE],
      [1, 0],
      Extrapolation.CLAMP
    );

    return {
      opacity,
      height: frontHeight,
      transform: [
        { translateY: offset + translateY.value },
        { scale: stackScale * scale.value },
      ],
    };
  });

  const handle: ToastHandle = { id: item.id, hide };

  const content = item.component ? (
    item.component(handle)
  ) : (
    <Toast variant={item.variant ?? 'default'} onHide={hide}>
      {item.icon === null ? null : (
        <Toast.Indicator>{item.icon ?? undefined}</Toast.Indicator>
      )}
      <Toast.Content>
        {item.label ? <Toast.Title>{item.label}</Toast.Title> : null}
        {item.description ? (
          <Toast.Description>{item.description}</Toast.Description>
        ) : null}
      </Toast.Content>
      {item.actionLabel ? (
        <Toast.Action onPress={() => item.onActionPress?.(handle)}>
          {item.actionLabel}
        </Toast.Action>
      ) : null}
      {(item.closable ?? !item.actionLabel) ? <Toast.Close /> : null}
    </Toast>
  );

  return (
    <Animated.View
      /* Reduced motion keeps the fade — a toast that appears with no transition
         at all is a jump-cut, and the arrival still has to be noticed — and
         drops the travel and the scale. */
      entering={
        reducedMotion
          ? FadeIn.duration(150)
          : placement === 'top'
            ? enteringTop
            : enteringBottom
      }
      exiting={
        reducedMotion
          ? FadeOut.duration(120)
          : placement === 'top'
            ? exitingTop
            : exitingBottom
      }
      pointerEvents="box-none"
      // Every toast is pinned to the same edge, so they overlap as a deck.
      // Newest on top. Horizontal inset lives here rather than as padding on
      // the anchor: Yoga positions absolute children against the border box,
      // so padding on the parent would not move them.
      className="absolute"
      style={{
        left: EDGE_INSET,
        right: EDGE_INSET,
        [placement === 'top' ? 'top' : 'bottom']: 0,
        zIndex: index,
      }}
    >
      <GestureDetector gesture={pan}>
        <Animated.View style={stackStyle}>{content}</Animated.View>
      </GestureDetector>

      {/*
        A hidden copy, purely to measure. The visible one above has its height
        forced by the animated style, so it can never report its natural size.
      */}
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="absolute left-0 right-0 opacity-0"
        onLayout={(event) => {
          const measured = event.nativeEvent.layout.height;
          heights.modify((value: Record<string, number>) => {
            'worklet';
            if (value[item.id] === measured) return value;
            return { ...value, [item.id]: measured };
          });
        }}
      >
        {content}
      </View>
    </Animated.View>
  );
}


/**
 * The deck for one edge of the screen.
 *
 * Toasts are not laid out in flow — each one is absolutely pinned to the same
 * edge and offset by its stack position, so they overlap like a deck of cards
 * with only the newest fully visible.
 */
function ToastStack({
  items,
  placement,
}: {
  items: readonly ToastItem[];
  placement: ToastPlacement;
}) {
  const insets = useSafeAreaInsets();
  // Natural heights, keyed by toast id. Written from the UI thread by each
  // slot's hidden measuring copy.
  const heights = useSharedValue<Record<string, number>>({});

  if (items.length === 0) return null;

  // Keep a couple beyond MAX_VISIBLE mounted so the ones fading out still
  // animate rather than popping.
  const visible = items.slice(-(MAX_VISIBLE + 1));
  const frontId = visible[visible.length - 1]!.id;

  return (
    // A zero-height anchor sitting at the safe-area edge. The toasts hang off
    // it — upward for bottom placement, downward for top — so the inset is
    // part of the anchor's position rather than padding, which Yoga would
    // ignore for absolutely positioned children.
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0"
      style={{
        [placement === 'top' ? 'top' : 'bottom']:
          (placement === 'top' ? insets.top : insets.bottom) + EDGE_INSET,
        height: 0,
      }}
    >
      {visible.map((item, index) => (
        <ToastSlot
          key={item.id}
          item={item}
          index={index}
          total={visible.length}
          frontId={frontId}
          heights={heights}
        />
      ))}
    </View>
  );
}

/**
 * Renders the toast queue. PanelUIProvider mounts this automatically — you
 * only need it directly if you build your own provider.
 */
export function ToastViewport() {
  const items = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot);

  useEffect(() => {
    /*
     * Pause on the two states that mean nobody can see the toast, rather than
     * on everything that is not `active`. Android reports `unknown` before it
     * has decided, and a toast raised in that window would otherwise have its
     * countdown parked with nothing coming to restart it.
     */
    // `string`, not AppStateStatus: React Native 0.88 types `currentState` as a plain string.
    const syncTimers = (state: string | null | undefined) => {
      if (state === 'background' || state === 'inactive') toastStore.pauseTimers();
      else toastStore.resumeTimers();
    };

    syncTimers(AppState.currentState);
    const subscription = AppState.addEventListener('change', syncTimers);
    return () => {
      subscription.remove();
      toastStore.pauseTimers();
    };
  }, []);

  if (items.length === 0) return null;

  const top = items.filter((item) => item.placement === 'top');
  const bottom = items.filter((item) => item.placement !== 'top');

  return (
    <Portal>
      <ToastStack items={top} placement="top" />
      <ToastStack items={bottom} placement="bottom" />
    </Portal>
  );
}

/**
 * Access the toast API.
 *
 * ```tsx
 * const { toast } = useToast();
 * toast.show({ variant: 'success', label: 'Saved' });
 * ```
 */
export function useToast() {
  return { toast };
}

export { toast, type ToastItem, type ToastPlacement, type ToastVariant, type ToastHandle };
export type { ToastOptions } from './toast-store';
