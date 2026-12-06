import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddCoHostModal } from "@/components/business-owner/cohosts/add-cohost-modal";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import { shareCoHostInvite } from "@/lib/cohost-invite";
import { formatIndianPhone } from "@/lib/phone";

export function CoHostDetailScreen() {
  const insets = useSafeAreaInsets();
  const { memberId } = useLocalSearchParams<{ memberId: string }>();
  const { sessionToken, user } = useSession();
  const detail = useQuery(
    anyApi.coHosts.memberDetail,
    sessionToken && memberId
      ? { token: sessionToken, memberId: memberId as never }
      : "skip",
  );
  const transferVehicles = useMutation(anyApi.coHosts.transferVehicles);
  const revokeMember = useMutation(anyApi.coHosts.revokeMember);

  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const inviterName =
    `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "Your team";

  const overviewForModal = useQuery(
    anyApi.coHosts.overview,
    supportModalOpen && sessionToken ? { token: sessionToken } : "skip",
  );

  const displayName = useMemo(() => {
    if (!detail?.member) return "Co-host";
    return (
      detail.member.displayName || formatIndianPhone(detail.member.phone)
    );
  }, [detail?.member]);

  const onTransfer = useCallback(() => {
    if (!detail?.transferTargets.length) {
      Alert.alert(
        "No transfer target",
        "Add another manager co-host before transferring vehicles.",
      );
      return;
    }

    const buttons = detail.transferTargets.map(
      (target: { _id: string; displayName?: string; phone: string }) => ({
        text: target.displayName || formatIndianPhone(target.phone),
        onPress: () => {
          Alert.alert(
            "Transfer all vehicles?",
            `Move ${detail.assignedVehicles.length} vehicle(s) from ${displayName} to ${target.displayName || formatIndianPhone(target.phone)}.`,
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Transfer",
                onPress: async () => {
                  if (!sessionToken || !memberId) return;
                  setBusy(true);
                  try {
                    await transferVehicles({
                      token: sessionToken,
                      fromMemberId: memberId as never,
                      toMemberId: target._id as never,
                    });
                    Alert.alert("Transferred", "Vehicle access has been moved.");
                  } catch (error) {
                    Alert.alert(
                      "Transfer failed",
                      error instanceof Error
                        ? error.message
                        : "Please try again.",
                    );
                  } finally {
                    setBusy(false);
                  }
                },
              },
            ],
          );
        },
      }),
    );

    Alert.alert("Transfer vehicles to", "Choose the co-host taking over.", [
      ...buttons,
      { text: "Cancel", style: "cancel" },
    ]);
  }, [
    detail,
    displayName,
    memberId,
    sessionToken,
    transferVehicles,
  ]);

  const onRemove = useCallback(() => {
    Alert.alert(
      "Remove co-host?",
      `${displayName} will lose access to all assigned vehicles. Supporting co-hosts under them will also be removed.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            if (!sessionToken || !memberId) return;
            setBusy(true);
            try {
              await revokeMember({
                token: sessionToken,
                memberId: memberId as never,
              });
              router.back();
            } catch (error) {
              Alert.alert(
                "Could not remove",
                error instanceof Error ? error.message : "Please try again.",
              );
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  }, [displayName, memberId, revokeMember, sessionToken]);

  const onShareInvite = useCallback(() => {
    if (!detail) return;
    void shareCoHostInvite({
      orgName: detail.orgName,
      inviterName,
    });
  }, [detail, inviterName]);

  if (!detail) {
    return (
      <View style={[styles.loading, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={c.brand.primary} />
      </View>
    );
  }

  const { member, assignedVehicles, supportMembers } = detail;
  const isManager = member.role === "manager";

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => router.back()} style={styles.backChip}>
          <MaterialIcons name="arrow-back" size={20} color={c.text.primary} />
        </Pressable>
        <Text style={styles.pageTitle}>{displayName}</Text>
        <Text style={styles.subtitle}>
          {member.role === "support" ? "Supporting co-host" : "Manager"} ·{" "}
          {formatIndianPhone(member.phone)}
          {member.title ? ` · ${member.title}` : ""}
        </Text>
        {member.status === "pending" ? (
          <View style={styles.pendingBanner}>
            <MaterialIcons name="info-outline" size={18} color={c.status.warningIcon} />
            <Text style={styles.pendingText}>
              Waiting for them to join Produx with this phone number. Share an
              invite so they know to sign up.
            </Text>
          </View>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View style={styles.metaCard}>
          <Text style={styles.metaLine}>
            {assignedVehicles.length} vehicle
            {assignedVehicles.length === 1 ? "" : "s"}
            {member.teamName ? ` · ${member.teamName}` : ""}
          </Text>
          {member.parentDisplayName ? (
            <Text style={styles.metaLine}>
              Reports to {member.parentDisplayName}
            </Text>
          ) : null}
        </View>

        <Text style={styles.sectionTitle}>Assigned vehicles</Text>
        {assignedVehicles.length === 0 ? (
          <Text style={styles.emptyCopy}>No vehicles assigned.</Text>
        ) : (
          assignedVehicles.map(
            (vehicle: {
              _id: string;
              title: string;
              registration: string;
              branchKey: string;
            }) => (
              <View key={vehicle._id} style={styles.vehicleCard}>
                <Text style={styles.vehicleTitle}>{vehicle.title}</Text>
                <Text style={styles.vehicleMeta}>
                  {vehicle.registration} · {vehicle.branchKey}
                </Text>
              </View>
            ),
          )
        )}

        {isManager && supportMembers.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Supporting co-hosts</Text>
            {supportMembers.map(
              (support: {
                _id: string;
                displayName?: string;
                phone: string;
                vehicleCount: number;
              }) => (
                <Pressable
                  key={support._id}
                  style={styles.supportCard}
                  onPress={() =>
                    router.push({
                      pathname: "/(business)/cohosts/[memberId]",
                      params: { memberId: support._id },
                    })
                  }
                >
                  <Text style={styles.supportName}>
                    {support.displayName || formatIndianPhone(support.phone)}
                  </Text>
                  <Text style={styles.supportMeta}>
                    {support.vehicleCount} vehicle
                    {support.vehicleCount === 1 ? "" : "s"}
                  </Text>
                </Pressable>
              ),
            )}
          </>
        ) : null}

        <Text style={styles.sectionTitle}>Actions</Text>
        <View style={styles.actionsCard}>
          {member.status === "pending" ? (
            <Pressable style={styles.actionRow} onPress={onShareInvite}>
              <MaterialIcons name="share" size={18} color={c.brand.primary} />
              <Text style={styles.actionLabel}>Share Produx invite</Text>
            </Pressable>
          ) : null}
          {isManager ? (
            <Pressable
              style={styles.actionRow}
              onPress={() => setSupportModalOpen(true)}
            >
              <MaterialIcons name="person-add" size={18} color={c.brand.primary} />
              <Text style={styles.actionLabel}>Add supporting co-host</Text>
            </Pressable>
          ) : null}
          {assignedVehicles.length > 0 ? (
            <Pressable
              style={styles.actionRow}
              disabled={busy}
              onPress={onTransfer}
            >
              <MaterialIcons name="swap-horiz" size={18} color={c.brand.primary} />
              <Text style={styles.actionLabel}>Transfer vehicles</Text>
            </Pressable>
          ) : null}
          <Pressable
            style={[styles.actionRow, styles.actionDanger]}
            disabled={busy}
            onPress={onRemove}
          >
            <MaterialIcons name="person-remove" size={18} color={c.status.errorText} />
            <Text style={styles.actionDangerLabel}>Remove co-host</Text>
          </Pressable>
        </View>
      </ScrollView>

      {overviewForModal ? (
        <AddCoHostModal
          visible={supportModalOpen}
          onClose={() => setSupportModalOpen(false)}
          orgName={detail.orgName}
          inviterName={inviterName}
          teams={overviewForModal.teams}
          branchGroups={overviewForModal.branchGroups}
          allVehicles={
            overviewForModal.allVehicles?.filter((v: { _id: string }) =>
              assignedVehicles.some((a: { _id: string }) => a._id === v._id),
            ) ?? []
          }
          managers={[
            {
              _id: member._id,
              displayName: member.displayName,
              phone: member.phone,
            },
          ]}
          parentMemberId={member._id}
          onCreated={() => setSupportModalOpen(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background.card, paddingHorizontal: 20 },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.background.card,
  },
  header: { paddingTop: 4, paddingBottom: 8, gap: 8 },
  backChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.background.input,
    alignItems: "center",
    justifyContent: "center",
  },
  pageTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    color: c.text.primary,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 22,
    color: c.text.secondary,
  },
  pendingBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: c.status.warningBg,
  },
  pendingText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.status.warningText,
  },
  metaCard: {
    marginTop: 8,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    gap: 4,
  },
  metaLine: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: c.text.secondary,
  },
  sectionTitle: {
    marginTop: 18,
    marginBottom: 8,
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.secondary,
  },
  emptyCopy: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
  },
  vehicleCard: {
    marginTop: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
  },
  vehicleTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.primary,
  },
  vehicleMeta: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: c.text.secondary,
  },
  supportCard: {
    marginTop: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
  },
  supportName: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.primary,
  },
  supportMeta: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: c.brand.primary,
  },
  actionsCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    overflow: "hidden",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border.default,
  },
  actionLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: c.text.primary,
  },
  actionDanger: { borderBottomWidth: 0 },
  actionDangerLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.status.errorText,
  },
});
