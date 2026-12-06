import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { FontFamily } from "@/constants/fonts";
import { ONBOARDING_INTRO_VIDEO } from "@/constants/onboarding";

type Short = {
  id: string;
  source: string | number;
  creator: string;
  caption: string;
  likes: number;
  comments: number;
};

// Sample reels. The first clip is bundled (plays offline); the rest stream from
// Google's public sample bucket. Swap for a Convex-backed feed when ready.
const SHORTS: Short[] = [
  {
    id: "1",
    source: ONBOARDING_INTRO_VIDEO,
    creator: "@produx",
    caption: "Welcome to Produx ✨",
    likes: 1240,
    comments: 86,
  },
  {
    id: "2",
    source:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    creator: "@bunny.studio",
    caption: "Behind the scenes 🎬 #shorts",
    likes: 982,
    comments: 41,
  },
  {
    id: "3",
    source:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    creator: "@dreamlab",
    caption: "Short film energy 🌙",
    likes: 2310,
    comments: 150,
  },
  {
    id: "4",
    source:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    creator: "@blaze",
    caption: "Turn it up 🔥",
    likes: 764,
    comments: 28,
  },
];

function formatCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K` : `${n}`;
}

function ActionButton({
  icon,
  label,
  tint = "#fff",
  onPress,
}: {
  icon: ComponentProps<typeof MaterialIcons>["name"];
  label: string;
  tint?: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.action} onPress={onPress} hitSlop={8}>
      <MaterialIcons name={icon} size={32} color={tint} />
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

function ShortItem({
  item,
  active,
  height,
}: {
  item: Short;
  active: boolean;
  height: number;
}) {
  const player = useVideoPlayer(item.source, (p) => {
    p.loop = true;
    p.muted = false;
  });
  const [liked, setLiked] = useState(false);
  const [paused, setPaused] = useState(false);

  // Only the item in view plays; a tap toggles pause on the active one.
  useEffect(() => {
    if (active && !paused) player.play();
    else player.pause();
  }, [active, paused, player]);

  return (
    <View style={[styles.page, { height }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => setPaused((v) => !v)}>
        <VideoView
          style={StyleSheet.absoluteFill}
          player={player}
          contentFit="cover"
          nativeControls={false}
        />
      </Pressable>

      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.6)"] as const}
        style={styles.scrim}
        pointerEvents="none"
      />

      {active && paused ? (
        <View style={styles.playOverlay} pointerEvents="none">
          <MaterialIcons name="play-arrow" size={72} color="rgba(255,255,255,0.9)" />
        </View>
      ) : null}

      <View style={styles.actions}>
        <ActionButton
          icon={liked ? "favorite" : "favorite-border"}
          tint={liked ? "#FF3B5C" : "#fff"}
          label={formatCount(item.likes + (liked ? 1 : 0))}
          onPress={() => {
            setLiked((v) => !v);
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        />
        <ActionButton
          icon="chat-bubble-outline"
          label={formatCount(item.comments)}
          onPress={() => {}}
        />
        <ActionButton icon="send" label="Share" onPress={() => {}} />
      </View>

      <View style={styles.meta}>
        <Text style={styles.creator}>{item.creator}</Text>
        <Text style={styles.caption} numberOfLines={2}>
          {item.caption}
        </Text>
      </View>
    </View>
  );
}

export function ShortsScreen() {
  const [height, setHeight] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  // viewability callback/config must keep a stable identity for FlatList.
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
      const first = viewableItems[0];
      if (first?.index != null) setActiveIndex(first.index);
    },
  ).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 80 }).current;

  return (
    <View
      style={styles.root}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
    >
      <StatusBar style="light" />
      {height > 0 ? (
        <FlatList
          data={SHORTS}
          keyExtractor={(i) => i.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <ShortItem item={item} active={index === activeIndex} height={height} />
          )}
          getItemLayout={(_, index) => ({
            length: height,
            offset: height * index,
            index,
          })}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          windowSize={3}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  page: { width: "100%", backgroundColor: "#000", justifyContent: "flex-end" },
  scrim: { position: "absolute", left: 0, right: 0, bottom: 0, height: "38%" },
  playOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    position: "absolute",
    right: 12,
    bottom: 96,
    alignItems: "center",
    gap: 20,
  },
  action: { alignItems: "center", gap: 4 },
  actionLabel: { color: "#fff", fontFamily: FontFamily.semiBold, fontSize: 12 },
  meta: { position: "absolute", left: 16, right: 80, bottom: 28, gap: 6 },
  creator: { color: "#fff", fontFamily: FontFamily.bold, fontSize: 16 },
  caption: {
    color: "rgba(255,255,255,0.92)",
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 19,
  },
});
