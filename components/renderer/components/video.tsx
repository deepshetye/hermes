import { useVideoPlayer, VideoView } from "expo-video";
import { Pressable, StyleSheet } from "react-native";

import { runCta } from "../cta";
import { useLayoutBox } from "../layout-context";
import type { RenderableProps } from "../types";

export interface VideoItemData {
  uri: string;
  /** Used when the host sizes items by aspect ratio. Defaults to 1 (square). */
  aspectRatio?: number;
  /** Routes via the CTA registry when the item is tapped. */
  ctaId?: string;
}

export function VideoItem({ node }: RenderableProps<VideoItemData>) {
  const { uri, aspectRatio = 1, ctaId } = node.data;
  const box = useLayoutBox(aspectRatio);

  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  return (
    <Pressable style={box} onPress={() => runCta(ctaId, node)}>
      <VideoView
        style={styles.media}
        player={player}
        contentFit="cover"
        nativeControls={false}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({ media: { flex: 1 } });
