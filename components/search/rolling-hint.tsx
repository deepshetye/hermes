import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  type StyleProp,
  type TextStyle,
} from "react-native";

const ROLL_DISTANCE = 16;
const INTERVAL_MS = 2800;
const DURATION_MS = 520;

/**
 * A vertically-rolling text ticker: shows one phrase at a time and rolls up to
 * the next on a timer (previous slides up + fades out, current rises in + fades
 * in). The animated value is reset in a layout effect — before paint — so the
 * visible text is always the correct phrase and the swap never flickers.
 */
export function RollingHint({
  phrases,
  numberOfLines = 1,
  textStyle,
}: {
  phrases: string[];
  numberOfLines?: number;
  textStyle?: StyleProp<TextStyle>;
}) {
  const [index, setIndex] = useState(0);
  // 1 = settled (current phrase shown); drops to 0 then animates back to 1 per roll.
  const anim = useRef(new Animated.Value(1)).current;
  const prevIndexRef = useRef(0);

  // Reset when the phrase list changes (e.g. expanded ⇄ collapsed hints).
  useEffect(() => {
    prevIndexRef.current = 0;
    anim.setValue(1);
    setIndex(0);
  }, [phrases, anim]);

  // Advance on a timer.
  useEffect(() => {
    if (phrases.length <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % phrases.length);
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, [phrases.length]);

  // Roll on each index change. Resetting to 0 here (pre-paint) means the first
  // painted frame already shows the previous phrase in place — no flash.
  useLayoutEffect(() => {
    if (index === prevIndexRef.current) return;
    anim.setValue(0);
    const run = Animated.timing(anim, {
      toValue: 1,
      duration: DURATION_MS,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    });
    run.start(({ finished }) => {
      if (finished) prevIndexRef.current = index;
    });
    return () => run.stop();
  }, [index, anim]);

  if (phrases.length === 0) return null;

  const prev = phrases[prevIndexRef.current % phrases.length] ?? "";
  const current = phrases[index] ?? "";

  const prevOpacity = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const prevY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -ROLL_DISTANCE],
  });
  const curOpacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const curY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [ROLL_DISTANCE, 0],
  });

  return (
    <Animated.View style={styles.wrap} pointerEvents="none">
      {prev !== current ? (
        <Animated.Text
          numberOfLines={numberOfLines}
          style={[
            styles.text,
            textStyle,
            { opacity: prevOpacity, transform: [{ translateY: prevY }] },
          ]}
        >
          {prev}
        </Animated.Text>
      ) : null}
      <Animated.Text
        numberOfLines={numberOfLines}
        style={[
          styles.text,
          textStyle,
          { opacity: curOpacity, transform: [{ translateY: curY }] },
        ]}
      >
        {current}
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  text: { position: "absolute", top: 0, left: 0, right: 0 },
});
