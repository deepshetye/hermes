import { Image } from "expo-image";
import { Pressable, StyleSheet } from "react-native";

import { runCta } from "../cta";
import { useLayoutBox } from "../layout-context";
import type { RenderableProps } from "../types";

export interface ImageItemData {
  uri: string;
  /** Used when the host sizes items by aspect ratio. Defaults to 1 (square). */
  aspectRatio?: number;
  /** Routes via the CTA registry when the item is tapped. */
  ctaId?: string;
}

export function ImageItem({ node }: RenderableProps<ImageItemData>) {
  const { uri, aspectRatio = 1, ctaId } = node.data;
  const box = useLayoutBox(aspectRatio);

  return (
    <Pressable style={box} onPress={() => runCta(ctaId, node)}>
      <Image source={{ uri }} style={styles.media} contentFit="cover" />
    </Pressable>
  );
}

const styles = StyleSheet.create({ media: { flex: 1 } });
