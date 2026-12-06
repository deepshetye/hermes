import * as Haptics from "expo-haptics";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Dimensions, Pressable, StyleSheet, View } from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { searchScreen as C } from "@/constants/theme";

import { modalRegistry, type ModalOptions, type ModalRenderProps } from "./modal-registry";

export type { ModalOptions } from "./modal-registry";

const SCREEN_H = Dimensions.get("window").height;
const MAX_MODALS = 3; // shortcut: hard cap, extra opens are ignored with a warn
const APP_SCALE = 0.92; // how far the background app shrinks behind a modal
const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1); // iOS sheet curve

// Where a flick would come to rest if it kept decelerating (Apple's decay form).
function project(velocity: number, deceleration = 0.998) {
  "worklet";
  return ((velocity / 1000) * deceleration) / (1 - deceleration);
}

type ModalEntry = {
  id: string; // unique instance id (what open() returns, what close() takes)
  Component: (props: ModalRenderProps) => ReactNode;
  params: any;
  options: ModalOptions;
  closing: boolean; // flipped by close(id); the Sheet animates out then removes itself
};

type ModalContextValue = {
  /** Open a registered modal by id with its params. Returns the instance id. */
  open: (id: string, params?: any, options?: ModalOptions) => string;
  /** Close one or more open modals by instance id, or the top-most if omitted. */
  close: (id?: string | string[]) => void;
  closeAll: () => void;
};

const ModalContext = createContext<ModalContextValue | null>(null);

export function useModal() {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error("useModal must be used inside <ModalProvider>");
  return ctx;
}

/**
 * Imperative handle for non-React callers (e.g. a CTA handler in
 * `register-ctas.ts`). Wired up by ModalProvider on mount — same idea as the
 * `router` singleton the CTA registry already uses.
 */
export const modalController: ModalContextValue = {
  open: () => "",
  close: () => {},
  closeAll: () => {},
};

export function ModalProvider({ children }: { children: ReactNode }) {
  const stackRef = useRef<ModalEntry[]>([]);
  const [, setTick] = useState(0);
  const sync = useCallback(() => setTick((t) => t + 1), []);
  const idRef = useRef(0);
  const reduced = useReducedMotion();
  const appScale = useSharedValue(1);

  const open = useCallback<ModalContextValue["open"]>(
    (id, params, options) => {
      const def = modalRegistry[id];
      if (!def) {
        if (__DEV__) console.warn(`[modal] no modal registered for "${id}"`);
        return "";
      }
      if (def.validate && !def.validate(params)) {
        if (__DEV__) console.warn(`[modal] invalid params for "${id}"`);
        return "";
      }
      const merged: ModalOptions = { ...def.options, ...options };
      if (merged.closePrevious) stackRef.current = [];
      if (stackRef.current.length >= MAX_MODALS) {
        if (__DEV__) console.warn(`[modal] max ${MAX_MODALS} modals reached`);
        return "";
      }
      const instanceId = `modal-${++idRef.current}`;
      merged.onBeforeOpen?.();
      stackRef.current = [
        ...stackRef.current,
        {
          id: instanceId,
          Component: def.component,
          params,
          options: merged,
          closing: false,
        },
      ];
      sync();
      return instanceId;
    },
    [sync]
  );

  const close = useCallback<ModalContextValue["close"]>(
    (id) => {
      const stack = stackRef.current;
      const ids =
        id == null
          ? stack.length
            ? [stack[stack.length - 1].id]
            : []
          : Array.isArray(id)
            ? id
            : [id];
      let changed = false;
      stackRef.current = stack.map((m) => {
        if (ids.includes(m.id) && !m.closing) {
          changed = true;
          return { ...m, closing: true };
        }
        return m;
      });
      if (changed) sync();
    },
    [sync]
  );

  const closeAll = useCallback(() => {
    let changed = false;
    stackRef.current = stackRef.current.map((m) => {
      if (!m.closing) {
        changed = true;
        return { ...m, closing: true };
      }
      return m;
    });
    if (changed) sync();
  }, [sync]);

  const remove = useCallback(
    (instanceId: string) => {
      stackRef.current = stackRef.current.filter((m) => m.id !== instanceId);
      sync();
    },
    [sync]
  );

  // Expose the imperative handle for CTA / non-React callers.
  useEffect(() => {
    modalController.open = open;
    modalController.close = close;
    modalController.closeAll = closeAll;
  }, [open, close, closeAll]);

  const stack = stackRef.current;
  const openCount = stack.reduce((n, m) => (m.closing ? n : n + 1), 0);

  // Shrink the whole app behind the modals while any is open.
  useEffect(() => {
    const target = openCount > 0 && !reduced ? APP_SCALE : 1;
    appScale.set(withTiming(target, { duration: 340, easing: EASE_SHEET }));
  }, [openCount, reduced, appScale]);

  const appStyle = useAnimatedStyle(() => {
    const s = appScale.get();
    const p = (1 - s) / (1 - APP_SCALE); // 0 (closed) → 1 (shrunk)
    return {
      transform: [{ translateY: p * 14 }, { scale: s }],
      borderRadius: p * 24,
    };
  });

  const ctx = useMemo(() => ({ open, close, closeAll }), [open, close, closeAll]);

  return (
    <ModalContext.Provider value={ctx}>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.app, appStyle]}>{children}</Animated.View>
        {stack.map((item) => (
          <Sheet
            key={item.id}
            item={item}
            reduced={reduced}
            onRemove={remove}
            requestClose={close}
          />
        ))}
      </GestureHandlerRootView>
    </ModalContext.Provider>
  );
}

function Sheet({
  item,
  reduced,
  onRemove,
  requestClose,
}: {
  item: ModalEntry;
  reduced: boolean;
  onRemove: (id: string) => void;
  requestClose: (id: string) => void;
}) {
  const translateY = useSharedValue(SCREEN_H);
  const dragStart = useSharedValue(0);
  const sheetH = useSharedValue(SCREEN_H);
  const dismissing = useRef(false);
  const velocity = useRef(0);
  const dismissable = item.options.dismissable ?? true;

  // Every dismissal (backdrop, drag, content, external) flips `closing` first so
  // the background app starts expanding in the same frame the sheet slides out.
  // The slide itself runs from the `item.closing` effect below.
  const requestDismiss = useCallback(
    (v = 0) => {
      velocity.current = v;
      requestClose(item.id);
    },
    [requestClose, item.id]
  );

  const finishClose = useCallback(() => {
    item.options.onAfterClose?.();
    onRemove(item.id);
  }, [item, onRemove]);

  // RN-thread callback so the entry worklet captures a plain function reference,
  // never `item` itself (its params can hold a Set/functions → not serializable).
  const notifyOpened = useCallback(() => item.options.onAfterOpen?.(), [item]);

  // Runs the slide-out once `closing` is set. Fires onBeforeClose once.
  const beginDismiss = useCallback(() => {
    if (dismissing.current) return;
    dismissing.current = true;
    item.options.onBeforeClose?.();
    const done = (finished?: boolean) => {
      "worklet";
      if (finished) scheduleOnRN(finishClose);
    };
    translateY.set(
      reduced
        ? withTiming(SCREEN_H, { duration: 150 }, done)
        : withSpring(
            SCREEN_H,
            {
              duration: 300,
              dampingRatio: 1,
              velocity: velocity.current,
              overshootClamping: true,
            },
            done
          )
    );
  }, [item, reduced, finishClose, translateY]);

  // Enter on mount.
  useEffect(() => {
    translateY.set(
      reduced
        ? withTiming(0, { duration: 150 })
        : withSpring(0, { duration: 300, dampingRatio: 0.8 }, (finished) => {
            "worklet";
            if (finished) scheduleOnRN(notifyOpened);
          })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // React to external close(id) / closeAll().
  useEffect(() => {
    if (item.closing) beginDismiss();
  }, [item.closing, beginDismiss]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(dismissable)
        .activeOffsetY([-10, 10])
        .onStart(() => {
          dragStart.set(translateY.get());
        })
        .onUpdate((e) => {
          const next = dragStart.get() + e.translationY;
          translateY.set(next < 0 ? next * 0.2 : next); // resist upward
        })
        .onEnd((e) => {
          const projected = translateY.get() + project(e.velocityY);
          if (projected > sheetH.get() * 0.4) {
            scheduleOnRN(requestDismiss, e.velocityY);
          } else {
            translateY.set(
              withSpring(0, { duration: 300, dampingRatio: 0.8, velocity: e.velocityY })
            );
            scheduleOnRN(Haptics.impactAsync, Haptics.ImpactFeedbackStyle.Light);
          }
        }),
    [dismissable, requestDismiss, translateY, dragStart, sheetH]
  );

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateY.get(), [0, SCREEN_H], [0.4, 0], Extrapolation.CLAMP),
  }));

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Pressable
        style={styles.fill}
        onPress={dismissable ? () => requestDismiss() : undefined}
      >
        <Animated.View style={[styles.backdrop, backdropStyle]} />
      </Pressable>
      <GestureDetector gesture={pan}>
        <Animated.View
          style={[styles.sheet, sheetStyle]}
          onLayout={(e) => sheetH.set(e.nativeEvent.layout.height)}
        >
          {dismissable ? <View style={styles.grabber} /> : null}
          <item.Component params={item.params} close={() => requestDismiss()} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  app: { flex: 1, overflow: "hidden", backgroundColor: C.canvas },
  overlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#000" },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: SCREEN_H * 0.92,
    backgroundColor: C.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
  },
  grabber: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: 8,
    backgroundColor: C.cardBorder,
  },
});
