import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Pressable, ScrollView, useWindowDimensions, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { tv, type VariantProps } from 'tailwind-variants';
import { DirectionLayer, ModalPortal } from '../../primitives/portal';
import { Scrim } from '../../primitives/scrim';
import { Text, type TextProps, textChildren } from '../../primitives/text';
import { useBackHandler } from '../../hooks/use-back-handler';
import { useDirection } from '../../hooks/use-direction';
import { cn } from '../../utils/cn';
import type { TextRef } from '../../primitives/refs';

interface DialogContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const DialogContext = createContext<DialogContextValue | null>(null);

function useDialog(component: string): DialogContextValue {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error(`${component} must be used within a <Dialog>`);
  }
  return context;
}

export interface DialogProps {
  children: ReactNode;
  /** Controlled open state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Initial state when uncontrolled. */
  defaultOpen?: boolean;
}

function DialogRoot({ children, open, onOpenChange, defaultOpen = false }: DialogProps) {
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

  return <DialogContext.Provider value={context}>{children}</DialogContext.Provider>;
}

interface DialogTriggerProps {
  children: ReactElement<{ onPress?: (...args: unknown[]) => void }>;
}

/** Wraps its child and opens the dialog on press. */
function DialogTrigger({ children }: DialogTriggerProps) {
  const { setOpen } = useDialog('Dialog.Trigger');
  if (!isValidElement(children)) return children;

  return cloneElement(children, {
    onPress: (...args: unknown[]) => {
      children.props.onPress?.(...args);
      setOpen(true);
    },
  });
}

export interface DialogContentProps extends ViewProps {
  className?: string;
  /** Tap on the backdrop closes the dialog. Default true. */
  dismissible?: boolean;
  /**
   * Frost the screen behind the dialog instead of dimming it. Uses `expo-blur`
   * when installed and falls back to the dim when it is not, so it is safe to
   * pass either way.
   *
   * Someone who has Reduce Transparency switched on gets an opaque
   * backdrop instead, which is the whole point of the setting.
   */
  blur?: boolean;
  /**
   * Scroll the body when the dialog is taller than the screen. Default true.
   *
   * The dialog is capped at the height of the safe area. Everything except a
   * `Dialog.Footer` placed directly inside `Dialog.Content` scrolls, and the
   * footer stays pinned below it so its actions can always be reached.
   *
   * The spacing between children moves to the scroller's content, so set it
   * with `contentClassName`; `className` still dresses the panel. Turn this
   * off for content that scrolls or drags on its own, such as a wheel picker.
   */
  scrollable?: boolean;
  /**
   * Classes for the scrolling body's content: spacing and alignment of the
   * children. Default `gap-1.5`. Ignored when `scrollable` is off.
   */
  contentClassName?: string;
  /**
   * What screen readers call the backdrop, which closes the dialog. Default
   * "Close dialog". When `dismissible` is off the backdrop is hidden from them
   * instead.
   */
  closeLabel?: string;
  children?: ReactNode;
}

/** The dialog's inset from the screen edges, in points: `p-6` on its layer. */
const SCREEN_INSET = 24;

function DialogContent({
  className,
  dismissible = true,
  blur = false,
  scrollable = true,
  contentClassName,
  closeLabel = 'Close dialog',
  children,
  ...props
}: DialogContentProps) {
  const context = useDialog('Dialog.Content');
  const { open, setOpen } = context;
  // Read before the portal: inside it the hook only sees the host.
  const dir = useDirection();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Without a cap a long dialog grows past the screen, in landscape or at a
  // large text size, and its footer ends up where nobody can reach it.
  const maxHeight = Math.max(0, height - insets.top - insets.bottom - SCREEN_INSET * 2);

  // While the dialog is up, the Android back button closes it rather than
  // popping the screen behind — but only when tapping outside would too.
  useBackHandler(open && dismissible, () => setOpen(false));

  if (!open) return null;

  /*
   * A footer directly inside the content is lifted out of the scroller, so it
   * stays on screen however far the body scrolls. One nested inside another
   * element scrolls with that element.
   */
  let body: ReactNode = textChildren(children);
  const footers: ReactNode[] = [];
  if (scrollable) {
    const rest: ReactNode[] = [];
    for (const child of Children.toArray(children)) {
      if (isValidElement(child) && child.type === DialogFooter) footers.push(child);
      else rest.push(child);
    }
    body = (
      <ScrollView
        // Sized by its content until the cap is reached, then it gives up
        // height to the footer and scrolls.
        style={{ flexGrow: 0, flexShrink: 1 }}
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName={cn('gap-1.5', contentClassName)}
      >
        {textChildren(rest)}
      </ScrollView>
    );
  }

  return (
    <ModalPortal>
      {/* Portal content mounts under PortalHost, outside this provider's
          subtree — re-provide the context so Dialog.Close etc. keep working. */}
      <DialogContext.Provider value={context}>
        <DirectionLayer dir={dir}>
        <Animated.View
        entering={FadeIn.duration(150)}
        exiting={FadeOut.duration(150)}
        className="absolute inset-0 items-center justify-center"
        style={{
          paddingTop: insets.top + SCREEN_INSET,
          paddingBottom: insets.bottom + SCREEN_INSET,
          paddingHorizontal: SCREEN_INSET,
        }}
      >
        <Scrim blur={blur} />
        <Pressable
          // A backdrop that does not close is not a control: hidden from
          // screen readers rather than announced as one that does nothing.
          accessible={dismissible}
          accessibilityElementsHidden={!dismissible}
          importantForAccessibility={dismissible ? 'auto' : 'no-hide-descendants'}
          accessibilityRole={dismissible ? 'button' : undefined}
          accessibilityLabel={dismissible ? closeLabel : undefined}
          className="absolute inset-0"
          onPress={dismissible ? () => setOpen(false) : undefined}
        />
        <Animated.View
          entering={ZoomIn.springify().damping(18).stiffness(250).mass(0.6)}
          exiting={FadeOut.duration(120)}
          accessibilityViewIsModal
          // `p-5` is `DIALOG_PADDING` above — a panel footer bleeds back out
          // through exactly this much, so the two move together.
          className={cn(
            'w-full max-w-sm rounded-2xl border border-border bg-popover p-5 shadow-lg',
            // The gap belongs to whichever view holds the children: the
            // scroller's content when there is one, the panel otherwise.
            !scrollable && 'gap-1.5',
            className
          )}
          {...props}
          style={[{ maxHeight }, props.style]}
          >
            {body}
            {footers}
          </Animated.View>
        </Animated.View>
        </DirectionLayer>
      </DialogContext.Provider>
    </ModalPortal>
  );
}

const DialogTitle = forwardRef<TextRef, TextProps>(
  ({ className, ...props }, ref) => (
    <Text
      ref={ref}
      size="lg"
      weight="semibold"
      className={cn('text-popover-foreground', className)}
      {...props}
    />
  )
);
DialogTitle.displayName = 'Dialog.Title';

const DialogDescription = forwardRef<TextRef, TextProps>(
  ({ className, ...props }, ref) => (
    <Text ref={ref} size="sm" muted className={className} {...props} />
  )
);
DialogDescription.displayName = 'Dialog.Description';

/**
 * The dialog's padding, in points. The panel footer bleeds back out through it,
 * so the two have to agree — a mismatch is a band inset from one edge.
 */
const DIALOG_PADDING = 20;

const dialogFooterVariants = tv({
  // Wraps, so two long labels, or a large text size, put the second action on
  // a line of its own instead of pushing it out of the dialog.
  base: 'flex-row flex-wrap items-center justify-end gap-2',
  variants: {
    /**
     * Whether the footer draws a surface of its own.
     *
     * `plain` is part of the dialog: same background, sitting under the content
     * with a gap above it. `panel` is a band set into it — a rule across the
     * top, a step darker, and the dialog's own bottom corners — which separates
     * what the dialog says from what you can do about it. Worth it on a dialog
     * with a form in it, where the buttons are otherwise one more row of it.
     */
    variant: {
      plain: 'mt-4',
      panel: 'mt-5 rounded-b-2xl border-t border-border bg-inset',
    },
  },
  defaultVariants: {
    variant: 'plain',
  },
});

export interface DialogFooterProps extends ViewProps, VariantProps<typeof dialogFooterVariants> {
  className?: string;
}

function DialogFooter({ className, variant, style, ...props }: DialogFooterProps) {
  return (
    <View
      /*
       * The bleed is a style rather than a class because it is arithmetic on the
       * dialog's own padding, and a class would be a second copy of that number
       * waiting to disagree with the first.
       */
      style={
        variant === 'panel'
          ? [
              {
                marginHorizontal: -DIALOG_PADDING,
                marginBottom: -DIALOG_PADDING,
                paddingHorizontal: DIALOG_PADDING,
                paddingVertical: 16,
              },
              style,
            ]
          : style
      }
      className={cn(dialogFooterVariants({ variant }), className)}
      {...props}
    />
  );
}

interface DialogCloseProps {
  children: ReactElement<{ onPress?: (...args: unknown[]) => void }>;
}

/** Wraps its child and closes the dialog on press. */
function DialogClose({ children }: DialogCloseProps) {
  const { setOpen } = useDialog('Dialog.Close');
  if (!isValidElement(children)) return children;

  return cloneElement(children, {
    onPress: (...args: unknown[]) => {
      children.props.onPress?.(...args);
      setOpen(false);
    },
  });
}

export const Dialog = Object.assign(DialogRoot, {
  Trigger: DialogTrigger,
  Content: DialogContent,
  Title: DialogTitle,
  Description: DialogDescription,
  Footer: DialogFooter,
  Close: DialogClose,
});
