import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { FontFamily } from "@/constants/fonts";
import { ONBOARDING_INTRO_VIDEO } from "@/constants/onboarding";
import { lightColors as c } from "@/constants/theme";

function OnboardingVideoLayer() {
  const player = useVideoPlayer(ONBOARDING_INTRO_VIDEO, (p) => {
    p.loop = true;
    p.muted = false;
    p.play();
  });

  useEffect(() => {
    return () => {
      // player.pause();
    };
  }, [player]);

  return (
    <VideoView
      style={StyleSheet.absoluteFill}
      player={player}
      contentFit="cover"
      nativeControls={false}
      allowsPictureInPicture={false}
    />
  );
}

export function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const ctaScale = useSharedValue(1);

  const goSignIn = () => {
    router.replace("/(auth)/sign-in");
  };

  const ctaStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ctaScale.value }],
  }));

  return (
    <View style={styles.root}>
      <OnboardingVideoLayer />

      <LinearGradient
        colors={[
          "transparent",
          c.ui.onboardingOverlayStart,
          c.ui.onboardingOverlayEnd,
        ]}
        locations={[0, 0.85, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View
        style={[
          styles.overlay,
          {
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom,
          },
        ]}
      >
        <View style={styles.bottomBlock}>
          <Animated.View style={ctaStyle}>
            <Pressable
              onPress={goSignIn}
              onPressIn={() => {
                ctaScale.value = withSpring(0.96, {
                  damping: 15,
                  stiffness: 400,
                });
              }}
              onPressOut={() => {
                ctaScale.value = withSpring(1, { damping: 12, stiffness: 320 });
              }}
              style={[styles.cta, { backgroundColor: c.background.card }]}
            >
              <ThemedText
                type="defaultSemiBold"
                style={[
                  styles.ctaLabel,
                  { color: c.text.primary, fontFamily: FontFamily.semiBold },
                ]}
              >
                Get started
              </ThemedText>
            </Pressable>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: c.ui.onboardingBg,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "space-between",
    paddingHorizontal: 24,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  skipWrap: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  skip: {
    fontFamily: FontFamily.medium,
    fontSize: 16,
  },
  bottomBlock: {
    gap: 24,
    marginTop: "auto",
    zIndex: 1,
  },
  textBlock: {
    gap: 12,
  },
  titleBlock: {
    gap: 4,
  },
  titleLine: {
    fontSize: 32,
    lineHeight: 38,
    textAlign: "left",
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: FontFamily.regular,
    textAlign: "left",
  },
  cta: {
    borderRadius: 50,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaLabel: {
    fontSize: 17,
  },
});
