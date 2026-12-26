import {
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewProps,
} from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  FadeIn,
  cancelAnimation,
  interpolate,
  runOnJS,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useComposedEventHandler,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tv } from 'tailwind-variants';
import { NativeHost, getComposeModifiers, getNativeUI, getSwiftUIModifiers } from '../../native';
import { XIcon } from '../../icons';
import { DirectionLayer, ModalPortal } from '../../primitives/portal';
import { DirectionContext, useDirection } from '../../hooks/use-direction';
import { Scrim } from '../../primitives/scrim';
import { Text, textChildren } from '../../primitives/text';
import { useBackHandler } from '../../hooks/use-back-handler';
import { cn } from '../../utils/cn';
import { impactKnock } from '../../utils/haptics';

/**
 * One spring for the whole surface, in Apple's two designer parameters rather
 * than mass/stiffness/damping — the sheet arriving, the sheet snapping back and
 * the sheet leaving used to be three slightly different springs, which is three
 * different weights for one object.
 *
 * A little under critically damped, so it settles without a bounce. A sheet
 * that overshoots reads as light, and a sheet is not light.
 *
 * Slower than the 300ms a small state change gets, and deliberately. This is a
 * large surface travelling most of the screen, and it is the same category of
 * movement as a screen transition rather than as a toggle — the platform's own
 * sheets are slower still. Taken at toggle speed it arrives before the eye has
 * followed it, which reads as a jump-cut to a different screen rather than as
 * something coming up from the bottom.
 */
const SPRING = { duration: 420, dampingRatio: 0.9 } as const;

/**
 * Leaving, where the far side of the travel is off screen: clamped, because a
 * spring allowed to overshoot past the bottom flashes a gap under the sheet on
 * its way back.
 */
const EXIT_SPRING = { duration: 380, dampingRatio: 1, overshootClamping: true } as const;

const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 800;

/**
 * Where a flick would come to rest if it kept decelerating — Apple's
 * exponential-decay form.
 *
 * Distance alone makes the sheet heavy: a short fast flick downward is
 * unmistakably a dismissal, and asking it to also travel 120 points first means
 * the reader has to throw the sheet twice.
 */
function project(velocity: number): number {
  'worklet';
  const decelerationRate = 0.998;
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

const sheetVariants = tv({
  base: 'border border-border bg-popover px-5 pt-2 shadow-lg',
  variants: {
    detached: {
      // Docked: the sheet is continuous with the bottom of the screen, so the
      // bottom edge is not a real edge and drawing a line along it would be a
      // rule through the middle of nothing.
      false: 'rounded-t-3xl border-b-0',
      // Floating: all four edges are real, so all four are drawn and all four
      // corners are rounded. The bottom gap depends on the safe area, so it is
      // set in the style rather than here — see `detachedGap`.
      true: 'mx-4 rounded-3xl',
    },
  },
  defaultVariants: {
    detached: false,
  },
});

interface BottomSheetContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const BottomSheetContext = createContext<BottomSheetContextValue | null>(null);

function useBottomSheet(component: string): BottomSheetContextValue {
  const context = useContext(BottomSheetContext);
  if (!context) {
    throw new Error(`${component} must be used within a <BottomSheet>`);
  }
  return context;
}

export interface BottomSheetProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  /**
   * Present the platform's own sheet instead of this one, so it gets the
   * system's detents, scroll interaction and dismiss gesture. Requires the
   * optional `@expo/ui` package; without it this prop does nothing.
   *
   * **Theme tokens do not apply to the sheet chrome** — the platform draws the
   * container, so `BottomSheet.Content`'s `className` and its drag handle are
   * ignored. The content inside is still yours.
   */
  native?: boolean;
  /**
   * Heights the native sheet can rest at. Omit to size to the content.
   * `{ fraction }` and `{ height }` are iOS-only; Android snaps them to the
   * nearest of `half` / `full`.
   */
  snapPoints?: ('half' | 'full' | { fraction: number } | { height: number })[];
  /**
   * Paint the native sheet a solid colour instead of the material the platform
   * draws it in by default.
   *
   * The platform's sheet is translucent — on iOS 26 that is Liquid Glass — and
   * what is behind it shows through. That is right for a sheet laid over
   * content worth glimpsing and wrong for one that is a surface of the app's
   * own, where the app's ground shifting under it reads as a mistake.
   *
   * `true` uses the theme's popover surface, so the sheet matches the rest of
   * the app in both schemes. A string paints that colour exactly.
   *
   * It only reaches the platform's sheet, so it does nothing without `native`.
   * On iOS below 16.4 the sheet keeps its material.
   */
  nativeBackground?: boolean | string;
}

/**
 * Roughly how tall the platform will make the sheet at a given detent, as a
 * fraction of the screen. Approximate on purpose — it is used as a floor for
 * the content, not as the sheet's real height, which the platform owns.
 */
const DETENT_FRACTION = { half: 0.5, full: 0.9 } as const;

/**
 * How long to treat a dismissal *we* asked for as still in flight.
 *
 * A timer, because there is nothing to wait on. The platform reports a
 * dismissal the reader performed — that report is the binding writing its new
 * value back — but not one we asked for, where the binding already holds the
 * value it would have written and the change is suppressed at the source. So
 * the only sheet whose departure can be observed is the one we did not ask to
 * leave.
 *
 * Comfortably past the system's own sheet transition, since the cost of being
 * late is a present held a little longer than it needed to be, and the cost of
 * being early is the platform dropping it and no sheet at all.
 */
const NATIVE_DISMISS_MS = 400;

/**
 * The height the content should at least fill for a given set of detents.
 *
 * Without this the hosted content sizes to itself and the platform centres
 * that smaller box inside the taller sheet, which is why a short sheet shows
 * its content floating in the middle. Filling the detent leaves nothing to
 * centre, so the content sits where it was written: at the top.
 *
 * Exported because a floor is not always enough. Content that is a *column* —
 * a list between a header and a composer — needs a definite height above it
 * before anything in it can be `flex-1`, and a minimum is not definite: the
 * list sizes to its own rows instead and pushes the composer off the bottom of
 * the sheet. Anything building that shape asks for the same number here rather
 * than working out the platform's detents a second time and disagreeing.
 */
export function bottomSheetDetentHeight(
  snapPoints: BottomSheetProps['snapPoints'],
  screenHeight: number
): number | undefined {
  if (!snapPoints?.length) return undefined;

  // The sheet opens at its first detent, so that is the one to fill.
  const first = snapPoints[0];
  if (first === 'half' || first === 'full') {
    return screenHeight * DETENT_FRACTION[first];
  }
  if (typeof first === 'object' && 'fraction' in first) {
    return screenHeight * first.fraction;
  }
  if (typeof first === 'object' && 'height' in first) return first.height;
  return undefined;
}

/**
 * The modifier that paints a native sheet's own surface, for whichever toolkit
 * is drawing it — or nothing, where neither is reachable.
 *
 * A sheet's surface is not the background of anything hosted in it. The
 * grabber's strip at the top and the safe-area inset at the bottom are the
 * sheet's own chrome, and a colour put behind the content stops short of both
 * of them — so the sheet arrives two-tone, and shifts as it moves between
 * detents. These two reach the surface itself.
 *
 * The toolkits do not share a vocabulary, so the question is asked of each in
 * its own terms rather than one answer being sent to both.
 */
function nativeSheetSurface(color: string): unknown[] | undefined {
  const swiftUI = getSwiftUIModifiers();
  if (swiftUI) return [swiftUI.presentationBackground(color)];

  const compose = getComposeModifiers();
  if (compose) return [compose.background(color)];

  return undefined;
}

/**
 * The modifiers that hold a native sheet still and hide its grabber, where the
 * platform has them. iOS only: Compose's sheet is not asked, and keeps its own
 * drag and handle.
 *
 * A sheet whose content takes drags — a canvas, a map — needs both. Left to
 * the platform, a downward stroke on the content moves the sheet instead.
 */
function nativeSheetBehaviour(
  dismissible: boolean,
  showGrabber: boolean
): unknown[] {
  const swiftUI = getSwiftUIModifiers();
  if (!swiftUI) return [];

  const modifiers: unknown[] = [];
  if (!dismissible && swiftUI.interactiveDismissDisabled) {
    modifiers.push(swiftUI.interactiveDismissDisabled(true));
  }
  if (!showGrabber && swiftUI.presentationDragIndicator) {
    modifiers.push(swiftUI.presentationDragIndicator('hidden'));
  }
  return modifiers;
}

/**
 * Set by the root so Content knows the platform is drawing the sheet, and with
 * which detents. Null means the styled sheet renders.
 */
const NativeSheetContext = createContext<{
  nativeUI: NonNullable<ReturnType<typeof getNativeUI>>;
  snapPoints: BottomSheetProps['snapPoints'];
  background: BottomSheetProps['nativeBackground'];
} | null>(null);

/**
 * The wiring between the sheet's drag and a scrolling body inside it. Set by
 * `Content`, filled in by `Body` — the two gestures have to agree on where the
 * list is scrolled to before either can decide whose drag it is.
 */
/*
 * Taken off the factory rather than imported by name: the package exports two
 * different `NativeGesture` types, and the one reachable from its entry point
 * is not the one `Gesture.Native()` returns.
 */
type ScrollGesture = ReturnType<typeof Gesture.Native>;

const SheetSurfaceContext = createContext<{
  scrollGesture: ScrollGesture;
  scrollOffset: SharedValue<number>;
  hasScrollable: SharedValue<boolean>;
  /**
   * Where the list is held while the sheet has the drag, or {@link UNHELD}
   * while it does not. Both gestures see every move of a shared drag, so
   * without a hold a sheet being pushed back up scrolls the list under it at
   * the same time.
   */
  scrollHold: SharedValue<number>;
} | null>(null);

/** `scrollHold` while the list is free to scroll. */
const UNHELD = -1;

/**
 * Whether the sheet has a height of its own for `Body` to fill.
 *
 * Provided by both the styled and the native sheet, because the body has to be
 * laid out differently in the two cases. A sized sheet is a definite column,
 * and the body takes what the header and footer leave. An `auto` sheet is
 * measured from its content — and a body that asks to fill it (`flex: 1`, a
 * basis of zero) asks for a share of nothing, so it comes out zero points tall
 * and everything in it disappears.
 */
const SheetSizedContext = createContext(false);

function BottomSheetRoot({
  children,
  open,
  onOpenChange,
  defaultOpen = false,
  native,
  snapPoints,
  nativeBackground,
}: BottomSheetProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = open !== undefined;
  const resolvedOpen = isControlled ? open : internalOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  const context = useMemo(
    () => ({ open: resolvedOpen, setOpen }),
    [resolvedOpen, setOpen]
  );

  const nativeUI = native ? getNativeUI() : null;
  const nativeSheet = useMemo(
    () => (nativeUI ? { nativeUI, snapPoints, background: nativeBackground } : null),
    [nativeBackground, nativeUI, snapPoints]
  );

  return (
    <BottomSheetContext.Provider value={context}>
      <NativeSheetContext.Provider value={nativeSheet}>
        {children}
      </NativeSheetContext.Provider>
    </BottomSheetContext.Provider>
  );
}

interface BottomSheetTriggerProps {
  children: ReactElement<{ onPress?: (...args: unknown[]) => void }>;
}

function BottomSheetTrigger({ children }: BottomSheetTriggerProps) {
  const { setOpen } = useBottomSheet('BottomSheet.Trigger');
  if (!isValidElement(children)) return children;

  return cloneElement(children, {
    onPress: (...args: unknown[]) => {
      children.props.onPress?.(...args);
      setOpen(true);
    },
  });
}

export interface BottomSheetContentProps extends ViewProps {
  className?: string;
  /**
   * Whether the reader can close the sheet themselves — by tapping the
   * backdrop, dragging it down, or pressing back on Android. Default true.
   *
   * Off, only your own controls close it. On the native sheet this also stops
   * the drag on iOS, which is what a sheet whose content takes drags needs.
   */
  dismissible?: boolean;
  /**
   * Show a close button in the top trailing corner — the right in a
   * left-to-right app, the left in a right-to-left one. On by default for the
   * styled sheet; ignored by the native sheet, which has its own dismiss
   * affordances.
   */
  showClose?: boolean;
  /**
   * Show the drag handle at the top of the sheet. On by default, because a
   * sheet that can be dragged should say so.
   *
   * Turn it off when the sheet draws its own — a component wrapping this one
   * to give the surface a material of its own has to put the handle on that
   * material, and a handle floating above it belongs to nothing.
   *
   * On the native sheet it hides the platform's grabber on iOS.
   */
  showGrabber?: boolean;
  /**
   * Float the sheet clear of the screen edges instead of docking it to the
   * bottom, so it reads as a card laid over the app rather than a drawer
   * pulled out of it. All four corners round and the bottom border comes back,
   * since a floating sheet has four real edges where a docked one has three.
   * On Android it floats above the navigation bar, so the system buttons stay
   * uncovered. Ignored by the native sheet, which the platform positions itself.
   */
  detached?: boolean;
  /**
   * Frost the screen behind the sheet instead of dimming it, so what is behind
   * stays legible as shape and colour while losing its detail. Needs the
   * optional `expo-blur`; without it this dims, rather than failing.
   *
   * Someone who has Reduce Transparency switched on gets an opaque
   * backdrop instead, which is the whole point of the setting.
   */
  blur?: boolean;
  /**
   * How tall the sheet opens.
   *
   * `auto` sizes to the content, which is right for a sheet that is a handful
   * of rows. It stops short of the status bar, and a `Body` inside it scrolls
   * once the content is taller than that. `half` and `full` fix the height
   * instead, for content that has to be given the room rather than allowed to
   * ask for it — a list, a form, a document. For any other height, pass a
   * number of points (`320`) or a percentage of the screen (`'30%'`). Every
   * fixed height is clamped to leave the status bar clear, so `full` is as tall
   * as the screen allows rather than as tall as the screen.
   *
   * On the native sheet this maps onto the platform's detents: a number becomes
   * `{ height }` and a percentage `{ fraction }`, which Android snaps to the
   * nearer of `half` and `full`.
   */
  size?: 'auto' | 'half' | 'full' | number | `${number}%`;
  /**
   * What screen readers call the backdrop, which closes the sheet. Default
   * "Close sheet". When `dismissible` is off the backdrop is hidden from them
   * instead. Ignored by the native sheet, whose backdrop is the platform's.
   */
  closeLabel?: string;
  children?: ReactNode;
}

/**
 * Fractions of the screen the sized sheets aim for. `full` is not 1: a sheet
 * that reached the top would have nothing behind it to read as laid *over*,
 * and the gap is what says the app is still there underneath.
 */
const SIZE_FRACTION = { half: 0.5, full: 0.94 } as const;

/** How tall `BottomSheet.Content` opens: a keyword, points, or a percentage of the screen. */
export type BottomSheetSize = NonNullable<BottomSheetContentProps['size']>;

/** A percentage string as a fraction of the screen, or `undefined` if it is not one. */
function percentFraction(size: BottomSheetSize): number | undefined {
  if (typeof size !== 'string' || !size.endsWith('%')) return undefined;
  const value = Number(size.slice(0, -1));
  return Number.isFinite(value) && value > 0 ? value / 100 : undefined;
}

/** The height a sized sheet aims for before it is clamped, or `undefined` for `auto`. */
function sizeTarget(size: BottomSheetSize, screenHeight: number): number | undefined {
  if (size === 'half' || size === 'full') return screenHeight * SIZE_FRACTION[size];
  if (typeof size === 'number') return Number.isFinite(size) && size > 0 ? size : undefined;
  const fraction = percentFraction(size);
  return fraction === undefined ? undefined : screenHeight * fraction;
}

/** The native sheet's detents for a `size`, or `undefined` to size to the content. */
function sizeSnapPoints(size: BottomSheetSize): BottomSheetProps['snapPoints'] {
  if (size === 'half' || size === 'full') return [size];
  if (typeof size === 'number') {
    return Number.isFinite(size) && size > 0 ? [{ height: size }] : undefined;
  }
  const fraction = percentFraction(size);
  return fraction === undefined ? undefined : [{ fraction: Math.min(fraction, 1) }];
}

function BottomSheetContent({
  className,
  dismissible = true,
  showClose = true,
  showGrabber = true,
  detached = false,
  blur = false,
  size = 'auto',
  closeLabel = 'Close sheet',
  children,
  ...props
}: BottomSheetContentProps) {
  const context = useBottomSheet('BottomSheet.Content');
  const { open, setOpen } = context;
  const nativeSheet = useContext(NativeSheetContext);
  const { height: screenHeight, width: screenWidth } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  // Read here, before the portal: inside it the hook only sees the host.
  const dir = useDirection();
  /*
   * Starts off screen, and the entrance is this value moving to zero.
   *
   * It used to start at rest and hand the travel to a `SlideInDown` layout
   * animation, which is a different mechanism with a different owner: the
   * backdrop is interpolated from `translateY`, so a sheet parked at that
   * animation's initial offset while `translateY` read zero drew a fully opaque
   * scrim over an empty screen. A layout animation that does not replay on a
   * remount inside the portal — two sheets sharing a screen is enough — left it
   * there for good, with no way back.
   *
   * Under reduced motion there is no travel to make, so it starts at rest and
   * the scrim's fade carries the change on its own.
   */
  const translateY = useSharedValue(reducedMotion ? 0 : screenHeight);
  const closeTint = useCSSVariable('--color-muted-foreground');
  // Read unconditionally, used only by the native branch: the platform draws
  // that sheet's container, so a token can only reach it as a colour handed
  // over, never as a class.
  const popoverSurface = useCSSVariable('--color-popover');

  /*
   * The scrolling body's gesture, if there is one. It is built here rather
   * than in `BottomSheet.Body` because the drag below has to name it, and a
   * gesture is composed before its children have mounted. `Body` attaches it
   * to its own scroll view; with no `Body` it is simply never attached, and
   * the drag reverts to owning every touch.
   *
   * Not cancelled when the finger leaves the list. Android cancels a native
   * scroll at its bounds by default, and a long upward scroll ends above the
   * list it started in — the list stopped dead partway through the stroke.
   */
  const scrollGesture = useMemo(
    () => Gesture.Native().shouldCancelWhenOutside(false),
    []
  );
  const scrollOffset = useSharedValue(0);
  const hasScrollable = useSharedValue(false);
  const scrollHold = useSharedValue(UNHELD);

  const close = useCallback(() => setOpen(false), [setOpen]);

  // The sheet closes on the Android back button while it is up, the same as a
  // backdrop tap — but only when it is dismissible.
  useBackHandler(open && dismissible, close);

  /*
   * The sheet outlives `open`, and this is what keeps it alive.
   *
   * It used to be removed from the tree in the same commit `open` flipped,
   * while an `exiting` layout animation was still declared on it. Reanimated
   * then held the detached views until that spring settled — and a `duration`
   * on a `springify()` animation is a target rather than a stop, so how long
   * that took was not something this file decided. Reopening inside that window
   * put a second sheet on screen with nothing coordinating the two.
   *
   * Now one animation owns the whole travel. Closing springs the sheet down and
   * clears `presented` from the spring's own completion callback, so the tree
   * comes down *after* the movement rather than during it. The backdrop is
   * derived from the same value, so it goes with it.
   *
   * Reopening mid-exit is the case this really fixes: `presented` is still
   * true, so nothing remounts and nothing new is scheduled — the spring is
   * cancelled and the same sheet is caught on its way down.
   */
  const [presented, setPresented] = useState(open);

  /*
   * Set the moment a swipe commits to dismissing, which is before `open` goes
   * false — the close is reported when the fling lands. Until then the sheet
   * is still open as far as anyone knows, and without this it would go on
   * taking touches for the whole of the fling.
   */
  const [flung, setFlung] = useState(false);

  useEffect(() => {
    if (open) {
      cancelAnimation(translateY);
      setFlung(false);
      if (!presented) {
        /*
         * A fresh mount starts off screen and this effect's own re-run — it
         * depends on `presented` — springs it up. Catching one that is still on
         * screen must not reset it under the finger, so this only runs when the
         * sheet had actually gone.
         */
        translateY.value = reducedMotion ? 0 : screenHeight;
        setPresented(true);
        return;
      }
      translateY.value = reducedMotion
        ? withTiming(0, { duration: 150 })
        : withSpring(0, SPRING);
      return;
    }

    if (!presented) return;

    const land = (finished?: boolean) => {
      'worklet';
      if (finished) runOnJS(setPresented)(false);
    };
    translateY.value = reducedMotion
      ? withTiming(screenHeight, { duration: 150 }, land)
      : withSpring(screenHeight, EXIT_SPRING, land);
  }, [open, presented, reducedMotion, screenHeight, translateY]);

  /*
   * The native sheet's own presentation queue, which the platform does not have.
   *
   * UIKit refuses to present a sheet while the previous one is still being
   * dismissed, and the request is dropped rather than queued — so a close
   * followed immediately by an open leaves nothing on screen, and the reader
   * sees a sheet that "took a moment" or never came at all.
   *
   * `isPresented` is therefore driven from here rather than straight from
   * `open`: a present that arrives during a dismissal is held, and let through
   * once that dismissal is over.
   *
   * Knowing when it is over is the hard half, because it depends on who asked.
   * A dismissal the reader performed is reported — that report is the platform
   * writing the new value back to us. One we asked for is not: the value is
   * already what the platform would have written, so the change is suppressed
   * at the source and no report is ever sent. A queue that waits for one
   * regardless waits for ever, and every present after the first is held —
   * which is a sheet that opens once and then never again, whether the flag was
   * raised by the reader's swipe or by a Close button inside the sheet.
   *
   * So the two are ended by their own means: the reader's by the report, ours
   * by {@link NATIVE_DISMISS_MS} — and by the report as well, if one turns up,
   * since arriving early is only ever an improvement.
   */
  const [nativePresented, setNativePresented] = useState(open);
  const nativeOnScreen = useRef(open);
  const nativeDismissing = useRef(false);
  const nativeDismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openRef = useRef(open);
  openRef.current = open;

  /** The dismissal is over: let a held present through, if one is waiting. */
  const endNativeDismissal = useCallback(() => {
    if (nativeDismissTimer.current !== null) {
      clearTimeout(nativeDismissTimer.current);
      nativeDismissTimer.current = null;
    }
    if (!nativeDismissing.current) return;
    nativeDismissing.current = false;

    if (openRef.current) {
      nativeOnScreen.current = true;
      setNativePresented(true);
    }
  }, []);

  useEffect(() => {
    if (!nativeSheet) return;

    if (open) {
      if (nativeDismissing.current) return;
      nativeOnScreen.current = true;
      setNativePresented(true);
      return;
    }

    // Only a sheet the platform still has on screen can be in the middle of
    // leaving. One the reader already swiped away has reported itself gone.
    if (nativeOnScreen.current) {
      nativeOnScreen.current = false;
      nativeDismissing.current = true;
      if (nativeDismissTimer.current !== null) clearTimeout(nativeDismissTimer.current);
      nativeDismissTimer.current = setTimeout(endNativeDismissal, NATIVE_DISMISS_MS);
    }
    setNativePresented(false);
  }, [endNativeDismissal, nativeSheet, open]);

  useEffect(
    () => () => {
      if (nativeDismissTimer.current !== null) clearTimeout(nativeDismissTimer.current);
    },
    []
  );

  const onNativeDismiss = useCallback(() => {
    // The platform reporting that its sheet has gone. Whatever asked for it,
    // there is nothing on screen now.
    nativeOnScreen.current = false;

    // Ours, or the reader's? A dismissal we asked for hands the queue back
    // ahead of its window; one the reader performed is a close to report.
    if (nativeDismissing.current) {
      endNativeDismissal();
      return;
    }

    if (dismissible) close();
  }, [close, dismissible, endNativeDismissal]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        /*
         * A locked sheet does not take the drag at all.
         *
         * Refusing the close is not enough on its own: the drag still moves
         * the sheet, and a controlled caller that declines `onOpenChange`
         * leaves it parked off the bottom of the screen — open as far as the
         * caller is concerned, invisible, and still taking every touch behind
         * a fully transparent backdrop. The backdrop press and the back
         * gesture were already gated; this is the third way out.
         */
        .enabled(dismissible)
        /*
         * A drag has to travel before it takes the touch. This detector wraps
         * the whole sheet, close button included, and an unqualified Pan
         * activates on a few pixels of drift — cancelling the press the button
         * is in the middle of, so a tap with any finger travel does nothing.
         */
        .activeOffsetY([-12, 12])
        /*
         * A scrolling body runs its own gesture, and without this the two
         * compete: whichever wins takes the touch outright, so either the
         * list never scrolls or the sheet never drags. Running them together
         * lets the rule below decide which one a given drag belongs to.
         */
        .simultaneousWithExternalGesture(scrollGesture)
        .onChange((event) => {
          /*
           * The list gets the drag until it has nothing left to scroll. Once
           * it is at the top the sheet takes over, which is the gesture people
           * already expect: pulling down on a list that cannot go further
           * pulls the sheet instead. The second clause keeps a sheet that is
           * already part-way dragged following the finger, so releasing the
           * drag halfway does not strand it.
           */
          if (hasScrollable.value && scrollOffset.value > 0 && translateY.value <= 0) {
            return;
          }
          const next = translateY.value + event.changeY;
          /*
           * Above its resting place the sheet rubber-bands — unless there is a
           * list in it, in which case an upward drag is a scroll and the sheet
           * stays where it is. Lifting the sheet as the list began to move
           * read as the sheet taking a drag that was meant for the list.
           */
          if (next <= 0 && hasScrollable.value) {
            translateY.value = 0;
            // Back at rest, the rest of the stroke is the list's again.
            scrollHold.value = UNHELD;
            return;
          }
          // The sheet has the drag now, so the list holds where it is. Never
          // below its top: a list caught mid-bounce is held at rest.
          if (scrollHold.value === UNHELD) {
            scrollHold.value = Math.max(scrollOffset.value, 0);
          }
          translateY.value = next > 0 ? next : next / 3;
        })
        .onEnd((event) => {
          /*
           * A drag that ends with the sheet at rest is not the sheet's to
           * settle. Over a list that is most of them, because the two gestures
           * share every drag — and read as the sheet's, a fast flick back up a
           * long list cleared the dismiss velocity and closed the sheet out
           * from under it.
           */
          if (scrollHold.value === UNHELD) return;
          /*
           * Velocity decides as much as distance does, and it is handed to the
           * animation rather than only consulted by it. A flat timing from
           * wherever the finger let go ignores how fast it was moving, so the
           * frame the touch ends is a visible seam between a fast drag and a
           * slow slide — the single detail that separates a sheet that follows
           * your hand from one that merely goes where you put it.
           */
          const projected = translateY.value + project(event.velocityY);
          /*
           * `dismissible` again, behind `.enabled()` rather than instead of
           * it. Disabling a gesture does not cancel a touch already in flight,
           * so a sheet locked mid-drag still arrives here — and without this
           * it would fling itself away on the strength of a decision the
           * caller has since revoked. Falling through snaps it back instead.
           */
          if (
            dismissible &&
            (projected > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY)
          ) {
            runOnJS(setFlung)(true);
            translateY.value = withSpring(
              screenHeight,
              { ...EXIT_SPRING, velocity: event.velocityY },
              (finished) => {
                if (finished) runOnJS(close)();
              }
            );
          } else {
            translateY.value = withSpring(0, { ...SPRING, velocity: event.velocityY });
            // It caught rather than went. Fired here, at the moment the sheet
            // commits to staying, not when it finishes arriving.
            runOnJS(impactKnock)();
          }
        })
        // Every way a drag can finish lets go of the list, a cancelled one
        // included — a hold left behind would pin the list for good.
        .onFinalize(() => {
          scrollHold.value = UNHELD;
        }),
    // Rebuilt only when one of these changes. Built inline it would be a new
    // gesture on every render — and the sheet re-renders while it is being
    // used, each time re-attaching the handler and dropping the live touch.
    [
      close,
      dismissible,
      screenHeight,
      translateY,
      scrollGesture,
      scrollOffset,
      hasScrollable,
      scrollHold,
    ]
  );

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  /*
   * The scrim's own progress is derived from `translateY`, so the backdrop
   * follows the sheet while it moves. Handing it to Scrim also keeps the
   * scrim from playing its own entering/exiting fade: a second FadeOut on
   * unmount starts from full opacity and flashes the backdrop back after the
   * sheet has already left.
   */
  const backdropProgress = useDerivedValue(() =>
    interpolate(
      translateY.value,
      [0, screenHeight],
      [1, 0],
      Extrapolation.CLAMP
    )
  );

  /*
   * How far a detached sheet floats above the bottom of the screen.
   *
   * On iOS it floats over the home indicator, which only takes a swipe. On
   * Android the bottom inset can be the three-button navigation bar, whose
   * buttons have to stay reachable, so the sheet sits above the inset.
   */
  const detachedGap =
    Platform.OS === 'android' ? Math.max(insets.bottom + 12, 24) : 24;

  /*
   * A sized sheet is clamped rather than handed its fraction outright.
   * `insets.top` is the status bar and the notch, and content that runs under
   * those is unreadable at exactly the moment the sheet is at its tallest.
   */
  const sheetCap = screenHeight - insets.top - (detached ? detachedGap : 8);
  const target = sizeTarget(size, screenHeight);
  const sizedHeight = target === undefined ? undefined : Math.min(target, sheetCap);

  const surface = useMemo(
    () => ({ scrollGesture, scrollOffset, hasScrollable, scrollHold }),
    [scrollGesture, scrollOffset, hasScrollable, scrollHold]
  );

  if (nativeSheet) {
    const { Host, BottomSheet: NativeBottomSheet, RNHostView } = nativeSheet.nativeUI;
    /*
     * `snapPoints` on the root is the finer control and wins; `size` is the
     * shorthand, and maps onto the platform's own detents rather than a
     * height, so a native sheet keeps the system's snapping.
     */
    const snapPoints =
      nativeSheet.snapPoints ?? sizeSnapPoints(size);
    /*
     * `true` means the theme's surface, and a string means itself. A token
     * that did not resolve is dropped rather than passed on — an unresolved
     * colour reaching the platform is a sheet painted some default, which is
     * further from the material than leaving the material alone.
     */
    const requested = nativeSheet.background;
    const surface =
      requested === true
        ? typeof popoverSurface === 'string'
          ? popoverSurface
          : undefined
        : typeof requested === 'string'
          ? requested
          : undefined;
    const painted = surface ? nativeSheetSurface(surface) ?? [] : [];
    const held = nativeSheetBehaviour(dismissible, showGrabber);
    const modifiers =
      painted.length || held.length ? [...painted, ...held] : undefined;
    // The platform owns presentation, so this stays mounted and toggles
    // isPresented rather than unmounting on close.
    //
    // RNHostView is not optional: our content is React Native, and the native
    // sheet cannot measure RN views directly. Without it the sheet sizes to
    // nothing and the content spills outside its container.
    return (
      <NativeHost
        host={Host}
        matchContents
        ignoreSafeArea="keyboard"
        style={{ position: 'absolute' }}
      >
        <NativeBottomSheet
          isPresented={nativePresented}
          onDismiss={onNativeDismiss}
          snapPoints={snapPoints}
          modifiers={modifiers}
        >
          <RNHostView matchContents>
            <BottomSheetContext.Provider value={context}>
              <DirectionContext.Provider value={dir}>
              <SheetSizedContext.Provider value={snapPoints !== undefined}>
              <View
                {...props}
                className={cn(
                  // The platform draws the container, but it hands us a bare
                  // box — padding and safe-area are still ours. The top
                  // padding has to clear the platform's grabber, which sits
                  // inside the sheet rather than above the content.
                  'justify-start gap-2 px-5 pb-2 pt-5',
                  className
                )}
                style={{
                  // The native sheet is outside the caller's `Direction` too.
                  direction: dir,
                  // An explicit width, not `w-full`. Inside the native host
                  // there is no parent width for a percentage to resolve
                  // against, so `100%` measures against nothing and the
                  // content lays out wider than the sheet it sits in.
                  width: screenWidth,
                  minHeight: bottomSheetDetentHeight(snapPoints, screenHeight),
                  paddingBottom: Math.max(insets.bottom, 16),
                }}
              >
                {textChildren(children)}
              </View>
              </SheetSizedContext.Provider>
              </DirectionContext.Provider>
            </BottomSheetContext.Provider>
          </RNHostView>
        </NativeBottomSheet>
      </NativeHost>
    );
  }

  // `presented`, not `open`: the sheet stays in the tree until its own exit
  // animation has finished putting it away.
  if (!presented) return null;

  return (
    <ModalPortal>
      {/* Portal content mounts under PortalHost, outside this provider's
          subtree — re-provide the context so nested consumers keep working. */}
      <BottomSheetContext.Provider value={context}>
        {/* The portal left the caller's `Direction` behind; put it back so the
            header, the body and the close button mirror in right-to-left. */}
        <DirectionLayer dir={dir}>
        {/*
          * Takes no touches once it is leaving. The sheet stays mounted until
          * its exit spring settles, and for all that time this layer and the
          * backdrop's Pressable cover the screen: a tap on the button that
          * opened the sheet landed on a backdrop whose close had already
          * happened, and did nothing. Reopening sets `open` again first, so a
          * sheet caught on its way down takes touches straight away.
          */}
        <View
          className="absolute inset-0 justify-end"
          pointerEvents={open && !flung ? 'auto' : 'none'}
        >
        {/* Derived from the same value the sheet moves on, so the backdrop
            cannot disagree with it: dragging the sheet halfway down lightens
            the screen behind it by half. Left to its own fade the scrim stayed
            fully dark until the sheet had gone, which reads as a dimmed screen
            with nothing on it. */}
        <View style={StyleSheet.absoluteFill}>
          {/* The scrim follows the same progress; the Pressable over it is what
              closes the sheet, since the scrim takes no touches. */}
          <Scrim blur={blur} progress={backdropProgress} />
          <Pressable
            // A backdrop that does not close is not a control: hidden from screen
            // readers rather than announced as one that does nothing.
            accessible={dismissible}
            accessibilityElementsHidden={!dismissible}
            importantForAccessibility={dismissible ? 'auto' : 'no-hide-descendants'}
            accessibilityRole={dismissible ? 'button' : undefined}
            accessibilityLabel={dismissible ? closeLabel : undefined}
            className="flex-1"
            onPress={dismissible ? close : undefined}
          />
        </View>
        <GestureDetector gesture={pan}>
          <Animated.View
            /*
             * The same spring the drag settles with, so a sheet caught halfway
             * through arriving and a sheet released after a drag are the same
             * object moving at the same weight.
             *
             * Reduced motion keeps the scrim's fade and drops the slide: the
             * state change still has to be legible, and it is the travel that
             * setting is about.
             */
            entering={reducedMotion ? FadeIn.duration(150) : undefined}
            accessibilityViewIsModal
            // VoiceOver's two-finger scrub closes a modal view, as it does
            // everywhere else on iOS.
            onAccessibilityEscape={dismissible ? close : undefined}
            className={sheetVariants({ detached, className })}
            {...props}
            // After the spread, and with the caller's own style folded in
            // rather than replacing the array: spread last, a caller passing
            // `style` for a height would silently drop the drag transform and
            // the safe-area padding with it.
            style={[
              sheetStyle,
              // A detached sheet's own bottom margin already clears the system
              // bar, so it takes plain padding rather than stacking the inset
              // on top of the gap.
              detached
                ? { marginBottom: detachedGap, paddingBottom: 16 }
                : { paddingBottom: Math.max(insets.bottom, 16) },
              sizedHeight === undefined
                ? { maxHeight: sheetCap }
                : { height: sizedHeight },
              props.style,
            ]}
          >
            <SheetSurfaceContext.Provider value={surface}>
            <SheetSizedContext.Provider value={sizedHeight !== undefined}>
              {showGrabber ? (
                <View className="mb-3 self-center">
                  <View className="h-1 w-10 rounded-full bg-muted-foreground/30" />
                </View>
              ) : null}
              {textChildren(children)}
              {/*
                * Last, and lifted above the content.
                *
                * Drawn before the children it was covered by whichever of them
                * reached the top-right corner — a title spanning the sheet's
                * width is enough — and in React Native a later sibling wins
                * the touch. The button still looked untouched, so the failure
                * read as intermittent: taps landing on the sliver above the
                * title worked, taps anywhere else went to the title and did
                * nothing. `hitSlop` made it worse by growing the part of the
                * target that was already buried.
                */}
              {showClose ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  onPress={close}
                  hitSlop={8}
                  className="absolute end-4 top-3 z-10 h-8 w-8 items-center justify-center rounded-full bg-muted active:opacity-70"
                >
                  <XIcon
                    size={16}
                    color={typeof closeTint === 'string' ? closeTint : undefined}
                  />
                </Pressable>
              ) : null}
            </SheetSizedContext.Provider>
            </SheetSurfaceContext.Provider>
          </Animated.View>
        </GestureDetector>
        </View>
        </DirectionLayer>
      </BottomSheetContext.Provider>
    </ModalPortal>
  );
}

export interface BottomSheetHeaderProps extends ViewProps {
  className?: string;
  /** Heading for the sheet. Strings are wrapped; anything else is drawn as given. */
  title?: ReactNode;
  /** A line under the title, for what the sheet is asking. */
  description?: ReactNode;
  children?: ReactNode;
}

/**
 * A fixed heading above the sheet's body.
 *
 * It exists mostly to reserve the top-right corner. The close button is
 * absolutely positioned there, so anything full-width at the top of a sheet
 * sits under it — a title is exactly that shape, and the end padding here is
 * what keeps the two from meeting. Being outside `Body` is the other half:
 * it stays put while the content scrolls under it, so the sheet still says
 * what it is once the list has moved.
 */
function BottomSheetHeader({
  className,
  title,
  description,
  children,
  ...props
}: BottomSheetHeaderProps) {
  return (
    <View className={cn('gap-1 pb-3 pe-12', className)} {...props}>
      {textChildren(title, (text) => (
        <Text size="lg" weight="semibold">
          {text}
        </Text>
      ))}
      {textChildren(description, (text) => (
        <Text size="sm" muted>
          {text}
        </Text>
      ))}
      {textChildren(children)}
    </View>
  );
}
BottomSheetHeader.displayName = 'BottomSheet.Header';

export interface BottomSheetBodyProps
  extends Omit<ComponentProps<typeof Animated.ScrollView>, 'ref'> {
  className?: string;
  /**
   * Android's overscroll effect, drawn when the list is pulled past an end.
   * Off by default: at the top of the list that pull moves the sheet, and the
   * effect would draw the content stretching inside a sheet that is already
   * moving.
   */
  overScrollMode?: 'auto' | 'always' | 'never';
  children?: ReactNode;
}

/**
 * The scrolling part of a sheet.
 *
 * In a sheet with a `size` it fills whatever the header and footer leave. In
 * an `auto` sheet it is as tall as its content, and scrolls once the sheet
 * has grown as tall as the screen allows — or as a `maxHeight` on the content
 * allows.
 *
 * A plain `ScrollView` works here too, but only one of the two gestures can
 * win a given drag and neither knows about the other, so the list and the
 * sheet fight over every downward swipe. This one reports where it is
 * scrolled to, which is what lets the sheet hold off until the list has run
 * out — pull down on a list at its top and the sheet comes with you, pull
 * down anywhere else and the list scrolls.
 */
const BottomSheetBody = forwardRef<
  ComponentRef<typeof Animated.ScrollView>,
  BottomSheetBodyProps
>(function BottomSheetBody(
  { className, children, onScroll, overScrollMode = 'never', ...props },
  ref
) {
  const surface = useContext(SheetSurfaceContext);
  const sized = useContext(SheetSizedContext);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const setRef = useCallback(
    (node: ComponentRef<typeof Animated.ScrollView> | null) => {
      scrollRef(node);
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref, scrollRef]
  );

  useEffect(() => {
    if (!surface) return;
    surface.hasScrollable.value = true;
    return () => {
      surface.hasScrollable.value = false;
      surface.scrollOffset.value = 0;
    };
  }, [surface]);

  /*
   * Pulled out before the handler rather than read off `surface` inside it.
   * A scroll handler is a worklet, and everything it closes over is copied to
   * the UI thread — closing over the context object would drag the gesture
   * along with it, and a gesture is not a value that can be copied.
   */
  const scrollOffset = surface?.scrollOffset;
  const scrollHold = surface?.scrollHold;

  const handler = useAnimatedScrollHandler((event) => {
    if (!scrollOffset) return;
    // The sheet has the drag: put the list back where it was rather than let
    // it scroll under a sheet that is moving.
    if (scrollHold && scrollHold.value !== UNHELD) {
      scrollTo(scrollRef, 0, scrollHold.value, false);
      scrollOffset.value = scrollHold.value;
      return;
    }
    scrollOffset.value = event.contentOffset.y;
  });

  /*
   * Composed, not replaced. A caller's `onScroll` arriving after this one used
   * to take its place, which silently cost the sheet the position report its
   * whole drag arrangement is built on — the list and the sheet went back to
   * fighting over every downward swipe, and nothing said why.
   *
   * It has to be an animated handler for the same reason this one is.
   */
  const composed = useComposedEventHandler([
    handler,
    (onScroll as typeof handler | undefined) ?? null,
  ]);

  const body = (
    <Animated.ScrollView
      ref={setRef}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      overScrollMode={overScrollMode}
      // In a sized sheet the body fills what the header and footer leave. In
      // an `auto` one it is as tall as its content and gives way once the
      // sheet reaches its cap, which is what makes a long list scroll.
      className={cn(sized ? 'flex-1' : 'shrink grow-0', className)}
      {...props}
      onScroll={composed}
    >
      {textChildren(children)}
    </Animated.ScrollView>
  );

  /*
   * The detector is what gives the scroll a handler the sheet's drag can name.
   * Without one the two are strangers, and the first to activate takes the
   * touch outright — which is the whole bug this part exists to solve.
   */
  if (!surface) return body;
  return <GestureDetector gesture={surface.scrollGesture}>{body}</GestureDetector>;
});
BottomSheetBody.displayName = 'BottomSheet.Body';

export interface BottomSheetFooterProps extends ViewProps {
  className?: string;
  children?: ReactNode;
}

/**
 * A row pinned below the body, for whatever the sheet is asking to be decided.
 * Outside `Body` so it stays reachable however far the content scrolls — an
 * action that has to be scrolled to is one people do not find.
 */
function BottomSheetFooter({
  className,
  children,
  ...props
}: BottomSheetFooterProps) {
  return (
    <View
      className={cn('gap-2 border-t border-border pt-3', className)}
      {...props}
    >
      {textChildren(children)}
    </View>
  );
}
BottomSheetFooter.displayName = 'BottomSheet.Footer';

export const BottomSheet = Object.assign(BottomSheetRoot, {
  Trigger: BottomSheetTrigger,
  Content: BottomSheetContent,
  Header: BottomSheetHeader,
  Body: BottomSheetBody,
  Footer: BottomSheetFooter,
});
