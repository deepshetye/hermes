import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

export default function RequirementsRoute() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Requirements</Text>
      </View>
      <View style={styles.body}>
        <View style={styles.iconWrap}>
          <MaterialIcons name="assignment" size={28} color={c.text.tertiary} />
        </View>
        <Text style={styles.emptyTitle}>No requirements yet</Text>
        <Text style={styles.emptyDesc}>
          Buyer requirements (RFQs) you post or receive will appear here.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background.card, paddingHorizontal: 20 },
  header: { paddingTop: 4, paddingBottom: 8 },
  pageTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    color: c.text.primary,
    letterSpacing: -0.4,
  },
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.background.input,
    marginBottom: 2,
  },
  emptyTitle: { fontFamily: FontFamily.semiBold, fontSize: 18, color: c.text.primary },
  emptyDesc: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: c.text.secondary,
    textAlign: "center",
    maxWidth: 300,
  },
});
