import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { RequirementCardData } from "@/components/renderer/components/requirement-card";
import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";
import type { ModalRenderProps } from "@/providers/modal-registry";

export function RequirementModal({
  params,
  close,
}: ModalRenderProps<RequirementCardData>) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.kind}>
          <Text style={styles.kindText}>Requirement</Text>
        </View>
        <Pressable onPress={close} hitSlop={8}>
          <MaterialIcons name="close" size={24} color={C.textMain} />
        </Pressable>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {params.title ? <Text style={styles.title}>{params.title}</Text> : null}
        {params.meta ? <Text style={styles.meta}>{params.meta}</Text> : null}
        {params.description ? (
          <Text style={styles.desc}>{params.description}</Text>
        ) : null}
        {params.tags?.length ? (
          <View style={styles.tags}>
            {params.tags.map((t) => (
              <View key={t} style={styles.tag}>
                <Text style={styles.tagText}>{t}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 8 }]}>
        <Pressable style={styles.respond} onPress={close}>
          <Text style={styles.respondText}>Respond to requirement</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexShrink: 1, paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  kind: {
    backgroundColor: C.buttonSurface,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  kindText: { fontFamily: FontFamily.bold, fontSize: 10, color: C.buttonText },
  scroll: { flexGrow: 0, flexShrink: 1 },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
    lineHeight: 26,
    color: C.textMain,
  },
  meta: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: C.textSubtle,
    marginTop: 6,
  },
  desc: {
    fontFamily: FontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    color: C.textSecondary,
    marginTop: 14,
  },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  tag: {
    backgroundColor: C.uiSubtle,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tagText: { fontFamily: FontFamily.medium, fontSize: 13, color: C.textSecondary },
  footer: { paddingTop: 16 },
  respond: {
    height: 50,
    borderRadius: 14,
    backgroundColor: C.buttonSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  respondText: { fontFamily: FontFamily.semiBold, fontSize: 15, color: C.buttonText },
});
