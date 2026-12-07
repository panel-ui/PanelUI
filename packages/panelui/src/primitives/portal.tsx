import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { ModalIsolationStore } from './modal-isolation-store';
import { PortalStore } from './portal-store';
import { captureFocusRestore, FocusRestorationStore } from './focus-restoration-store';
import { DirectionContext, type DirectionValue } from '../hooks/use-direction';

const PortalContext = createContext<PortalStore | null>(null);
const ModalIsolationContext = createContext<ModalIsolationStore | null>(null);
const FocusRestorationContext = createContext<FocusRestorationStore | null>(null);

export function PortalProvider({ children }: { children: ReactNode }) {
  const portalStoreRef = useRef<PortalStore | null>(null);
  const modalStoreRef = useRef<ModalIsolationStore | null>(null);
  const focusStoreRef = useRef<FocusRestorationStore | null>(null);
  portalStoreRef.current ??= new PortalStore();
  modalStoreRef.current ??= new ModalIsolationStore();
  focusStoreRef.current ??= new FocusRestorationStore();
  return (
    <PortalContext.Provider value={portalStoreRef.current}>
      <ModalIsolationContext.Provider value={modalStoreRef.current}>
        <FocusRestorationContext.Provider value={focusStoreRef.current}>
          {children}
        </FocusRestorationContext.Provider>
      </ModalIsolationContext.Provider>
    </PortalContext.Provider>
  );
}

function usePortalStore(component: string): PortalStore {
  const store = useContext(PortalContext);
  if (!store) {
    throw new Error(`${component} must be used within a <PanelUIProvider>`);
  }
  return store;
}

/** Renders children into the nearest PortalHost (above everything else). */
export function Portal({ children }: { children: ReactNode }) {
  const store = usePortalStore('Portal');
  const key = useId();

  /*
   * Two effects, because they answer to different things.
   *
   * `children` is a new element on every render of whatever owns the portal,
   * so an effect that both mounted and unmounted on it ran `unmount` then
   * `mount` for every one of those renders — deleting the key from the store
   * and putting it straight back, twice through `emit`, twice through a new
   * Map, and a full re-render of the host each time. An open sheet re-rendering
   * as its content changes paid that on every frame it changed on.
   *
   * Split, the update is an update and the teardown happens once, when the
   * portal actually goes away.
   */
  useEffect(() => {
    store.mount(key, children);
  }, [store, key, children]);

  useEffect(() => () => store.unmount(key), [store, key]);

  return null;
}

/** A portal that owns modal focus until it unmounts. */
export function ModalPortal({ children }: { children: ReactNode }) {
  const store = useModalIsolationStore('ModalPortal');
  const focusStore = useFocusRestorationStore('ModalPortal');
  const owner = useId();

  useEffect(() => {
    const releaseIsolation = store.acquire(owner);
    const releaseFocus = focusStore.acquire(owner, captureFocusRestore());
    return () => {
      releaseIsolation();
      releaseFocus();
    };
  }, [focusStore, owner, store]);

  return <Portal>{children}</Portal>;
}

/**
 * Puts the reading direction back on portalled content.
 *
 * A portal renders under `PortalHost`, so its content no longer sits inside the
 * `Direction` it was written in. It loses the context, which `Text` and
 * `useDirection()` read, and it loses the `direction` style, which Yoga uses to
 * mirror rows and `start`/`end` insets. This restores both.
 *
 * Read the direction with `useDirection()` in the component, before the
 * portal, and pass it in: inside the portal the hook can only see the host.
 * The layer fills the screen and passes touches through wherever its content
 * has nothing.
 */
export function DirectionLayer({ dir, children }: { dir: DirectionValue; children: ReactNode }) {
  const style = useMemo(() => [StyleSheet.absoluteFill, { direction: dir }] as const, [dir]);
  return (
    <DirectionContext.Provider value={dir}>
      <View pointerEvents="box-none" style={style}>
        {children}
      </View>
    </DirectionContext.Provider>
  );
}

/** A non-isolating portal that returns browser focus to what opened it. */
export function FocusRestorePortal({ children }: { children: ReactNode }) {
  const store = useFocusRestorationStore('FocusRestorePortal');
  const owner = useId();

  useEffect(() => store.acquire(owner, captureFocusRestore()), [owner, store]);

  return <Portal>{children}</Portal>;
}

/** Whether any modal portal currently owns focus. */
export function useModalIsolationActive(): boolean {
  const store = useModalIsolationStore('useModalIsolationActive');
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

function useModalIsolationStore(component: string): ModalIsolationStore {
  const store = useContext(ModalIsolationContext);
  if (!store) {
    throw new Error(`${component} must be used within a <PanelUIProvider>`);
  }
  return store;
}

function useFocusRestorationStore(component: string): FocusRestorationStore {
  const store = useContext(FocusRestorationContext);
  if (!store) {
    throw new Error(`${component} must be used within a <PanelUIProvider>`);
  }
  return store;
}

/** Mount point for portaled content. PanelUIProvider renders one automatically. */
export function PortalHost() {
  const store = usePortalStore('PortalHost');
  const portals = useSyncExternalStore(store.subscribe, store.getSnapshot);

  return (
    <>
      {Array.from(portals.entries(), ([key, { node, leaving }]) => (
        /*
         * Every entry sits in a full-screen layer from its first render, so the
         * frame it is marked `leaving` changes one prop rather than remounting
         * the content. `box-none` passes through wherever the content has
         * nothing, which is how an open overlay already behaved. `none` is the
         * frame before removal: views Reanimated keeps on screen to finish an
         * exit animation then sit under a layer that takes no touches, so a tap
         * on the screen behind reaches it. `collapsable` keeps the layer from
         * being flattened away, since the prop has to live on a real view.
         */
        <View
          key={key}
          collapsable={false}
          pointerEvents={leaving ? 'none' : 'box-none'}
          style={StyleSheet.absoluteFill}
        >
          {node}
        </View>
      ))}
    </>
  );
}
