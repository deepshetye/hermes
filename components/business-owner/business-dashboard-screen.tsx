import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";

const comingSoon = (label: string) => () =>
  Alert.alert(label, "This will be available soon.");

function StatTile({
  label,
  value,
  icon,
  tint,
}: {
  label: string;
  value: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  tint: string;
}) {
  return (
    <View style={styles.statTile}>
      <View style={[styles.statIcon, { backgroundColor: tint }]}>
        <MaterialIcons name={icon} size={18} color={c.text.inverse} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuickAction({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.quickAction} onPress={onPress}>
      <View style={styles.quickIcon}>
        <MaterialIcons name={icon} size={22} color={c.brand.primary} />
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
  );
}

export function BusinessDashboardScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useSession();
  const businessName =
    `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "Your business";

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Dashboard</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        {/* Storefront */}
        <View style={styles.storeCard}>
          <View style={styles.storeTop}>
            <View style={styles.storeAvatar}>
              <MaterialIcons name="storefront" size={22} color={c.brand.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.storeName} numberOfLines={1}>
                {businessName}
              </Text>
              <Text style={styles.storeUrl} numberOfLines={1}>
                produx.club/b/…
              </Text>
            </View>
          </View>
          <View style={styles.storeActions}>
            <Pressable style={styles.storeBtn} onPress={comingSoon("Share store")}>
              <MaterialIcons name="ios-share" size={16} color={c.text.inverse} />
              <Text style={styles.storeBtnText}>Share store</Text>
            </Pressable>
            <Pressable
              style={styles.storeBtnGhost}
              onPress={comingSoon("Preview store")}
            >
              <MaterialIcons name="qr-code-2" size={16} color={c.brand.primary} />
              <Text style={styles.storeBtnGhostText}>QR</Text>
            </Pressable>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsGrid}>
          <StatTile label="Store views" value="—" icon="visibility" tint={c.brand.primary} />
          <StatTile label="Listings" value="—" icon="inventory-2" tint="#8A6FE8" />
          <StatTile label="Orders" value="—" icon="receipt-long" tint={c.brand.accent} />
          <StatTile label="Reviews" value="—" icon="star-rate" tint="#E8A13A" />
        </View>

        {/* Quick actions */}
        <Text style={styles.sectionTitle}>Quick actions</Text>
        <View style={styles.quickRow}>
          <QuickAction
            label="New listing"
            icon="add-box"
            onPress={() =>
              router.push({
                pathname: "/(business)/listing/[listingId]",
                params: { listingId: "new" },
              })
            }
          />
          <QuickAction
            label="New invoice"
            icon="post-add"
            onPress={() =>
              router.push({
                pathname: "/(business)/order/[orderId]",
                params: { orderId: "new" },
              })
            }
          />
          <QuickAction
            label="Share"
            icon="ios-share"
            onPress={comingSoon("Share store")}
          />
        </View>

        {/* Recent orders */}
        <Text style={styles.sectionTitle}>Recent orders</Text>
        <View style={styles.emptyCard}>
          <MaterialIcons name="receipt-long" size={26} color={c.text.tertiary} />
          <Text style={styles.emptyText}>No orders yet</Text>
          <Text style={styles.emptySub}>New orders and invoices will show here.</Text>
        </View>
      </ScrollView>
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

  storeCard: {
    marginTop: 10,
    backgroundColor: c.background.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.border.default,
    padding: 16,
    gap: 14,
  },
  storeTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  storeAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.brand.accentLight,
  },
  storeName: { fontFamily: FontFamily.semiBold, fontSize: 16, color: c.text.primary },
  storeUrl: {
    marginTop: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
  },
  storeActions: { flexDirection: "row", gap: 10 },
  storeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: 12,
    backgroundColor: c.brand.primary,
  },
  storeBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.inverse,
  },
  storeBtnGhost: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
  },
  storeBtnGhostText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.brand.primary,
  },

  statsGrid: {
    marginTop: 18,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statTile: {
    width: "47%",
    flexGrow: 1,
    backgroundColor: c.background.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    padding: 14,
    gap: 6,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    marginTop: 2,
    fontFamily: FontFamily.bold,
    fontSize: 22,
    color: c.text.primary,
  },
  statLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
  },

  sectionTitle: {
    marginTop: 22,
    marginBottom: 10,
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: c.text.primary,
  },
  quickRow: { flexDirection: "row", gap: 12 },
  quickAction: {
    flex: 1,
    alignItems: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.card,
  },
  quickIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.brand.accentLight,
  },
  quickLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.primary,
  },

  emptyCard: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 34,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.card,
  },
  emptyText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: c.text.primary,
  },
  emptySub: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
  },
});
