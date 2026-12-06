import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddCoHostModal } from "@/components/business-owner/cohosts/add-cohost-modal";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import { formatIndianPhone } from "@/lib/phone";

function StatusPill({ status }: { status: string }) {
  const isPending = status === "pending";
  return (
    <View
      style={[
        styles.statusPill,
        isPending ? styles.statusPending : styles.statusActive,
      ]}
    >
      <Text
        style={[
          styles.statusLabel,
          isPending ? styles.statusPendingLabel : styles.statusActiveLabel,
        ]}
      >
        {isPending ? "Awaiting signup" : "Active"}
      </Text>
    </View>
  );
}

export function CoHostsScreen() {
  const insets = useSafeAreaInsets();
  const { sessionToken, user } = useSession();
  const overview = useQuery(
    anyApi.coHosts.overview,
    sessionToken ? { token: sessionToken } : "skip",
  );
  const createTeam = useMutation(anyApi.coHosts.createTeam);

  const [addOpen, setAddOpen] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [teamLocation, setTeamLocation] = useState("");
  const [creatingTeam, setCreatingTeam] = useState(false);

  const inviterName =
    `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "Your team";

  const managers = useMemo(
    () =>
      (overview?.members ?? []).filter(
        (m: { role: string }) => m.role === "manager",
      ),
    [overview?.members],
  );

  const onCreateTeam = useCallback(async () => {
    if (!sessionToken) return;
    const name = teamName.trim();
    if (!name) {
      Alert.alert("Name required", "Enter a team name such as Mumbai Central.");
      return;
    }
    setCreatingTeam(true);
    try {
      await createTeam({
        token: sessionToken,
        name,
        locationLabel: teamLocation.trim() || undefined,
      });
      setTeamModalOpen(false);
      setTeamName("");
      setTeamLocation("");
    } catch (error) {
      Alert.alert(
        "Could not create team",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setCreatingTeam(false);
    }
  }, [createTeam, sessionToken, teamLocation, teamName]);

  if (!overview) {
    return (
      <View style={[styles.loading, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={c.brand.primary} />
      </View>
    );
  }

  const orgName = overview.org?.name ?? `${inviterName}'s fleet`;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          hitSlop={12}
          onPress={() => router.back()}
          style={styles.backChip}
        >
          <MaterialIcons name="arrow-back" size={20} color={c.text.primary} />
        </Pressable>
        <Text style={styles.pageTitle}>Co-Hosts</Text>
        <Text style={styles.subtitle}>
          Assign branch managers and supporting staff to vehicles across your
          fleet.
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>{orgName}</Text>
        <Text style={styles.summaryMeta}>
          {overview.members.length} co-host
          {overview.members.length === 1 ? "" : "s"} · {overview.totalVehicles}{" "}
          vehicle{overview.totalVehicles === 1 ? "" : "s"} ·{" "}
          {overview.branchGroups.length} location
          {overview.branchGroups.length === 1 ? "" : "s"}
        </Text>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Location teams</Text>
        <Pressable onPress={() => setTeamModalOpen(true)}>
          <Text style={styles.linkAction}>Add team</Text>
        </Pressable>
      </View>
      {overview.teams.length === 0 ? (
        <Text style={styles.emptyHint}>
          Group co-hosts by city or branch — useful when you operate at scale.
        </Text>
      ) : (
        <View style={styles.teamRow}>
          {overview.teams.map(
            (team: {
              _id: string;
              name: string;
              memberCount: number;
              locationLabel?: string;
            }) => (
              <View key={team._id} style={styles.teamChip}>
                <Text style={styles.teamChipTitle}>{team.name}</Text>
                <Text style={styles.teamChipMeta}>
                  {team.memberCount} member
                  {team.memberCount === 1 ? "" : "s"}
                  {team.locationLabel ? ` · ${team.locationLabel}` : ""}
                </Text>
              </View>
            ),
          )}
        </View>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>People</Text>
        <Pressable
          onPress={() => {
            if (overview.totalVehicles === 0) {
              Alert.alert(
                "Add vehicles first",
                "List at least one vehicle before inviting co-hosts.",
              );
              return;
            }
            setAddOpen(true);
          }}
        >
          <Text style={styles.linkAction}>Add co-host</Text>
        </Pressable>
      </View>

      <FlatList
        style={styles.list}
        data={overview.members}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <MaterialIcons name="groups" size={28} color={c.text.tertiary} />
            <Text style={styles.emptyTitle}>No co-hosts yet</Text>
            <Text style={styles.emptyCopy}>
              Invite branch managers by phone. If they are not on Produx, share an
              invite after saving.
            </Text>
          </View>
        }
        renderItem={({
          item,
        }: {
          item: {
            _id: string;
            displayName?: string;
            phone: string;
            role: string;
            status: string;
            title?: string;
            teamName?: string;
            vehicleCount: number;
            parentDisplayName?: string;
          };
        }) => (
          <Pressable
            style={styles.memberCard}
            onPress={() =>
              router.push({
                pathname: "/(business)/cohosts/[memberId]",
                params: { memberId: item._id },
              })
            }
          >
            <View style={styles.memberTop}>
              <View style={styles.memberMain}>
                <Text style={styles.memberName}>
                  {item.displayName || formatIndianPhone(item.phone)}
                </Text>
                <Text style={styles.memberPhone}>
                  {item.displayName ? formatIndianPhone(item.phone) : null}
                  {item.title ? ` · ${item.title}` : ""}
                </Text>
              </View>
              <StatusPill status={item.status} />
            </View>
            <Text style={styles.memberMeta}>
              {item.role === "support" ? "Supporting" : "Manager"}
              {item.teamName ? ` · ${item.teamName}` : ""}
              {item.parentDisplayName
                ? ` · reports to ${item.parentDisplayName}`
                : ""}
            </Text>
            <Text style={styles.memberVehicles}>
              {item.vehicleCount} vehicle{item.vehicleCount === 1 ? "" : "s"}
            </Text>
          </Pressable>
        )}
      />

      <AddCoHostModal
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        orgName={orgName}
        inviterName={inviterName}
        teams={overview.teams}
        branchGroups={overview.branchGroups}
        allVehicles={overview.allVehicles ?? []}
        managers={managers}
        onCreated={() => setAddOpen(false)}
      />

      <Modal visible={teamModalOpen} transparent animationType="fade">
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setTeamModalOpen(false)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>New location team</Text>
            <TextInput
              value={teamName}
              onChangeText={setTeamName}
              placeholder="Team name"
              placeholderTextColor={c.text.placeholder}
              style={styles.modalInput}
            />
            <TextInput
              value={teamLocation}
              onChangeText={setTeamLocation}
              placeholder="Location label (optional)"
              placeholderTextColor={c.text.placeholder}
              style={styles.modalInput}
            />
            <Pressable
              disabled={creatingTeam}
              style={styles.modalSave}
              onPress={() => void onCreateTeam()}
            >
              {creatingTeam ? (
                <ActivityIndicator color={c.text.onPrimary} />
              ) : (
                <Text style={styles.modalSaveLabel}>Create team</Text>
              )}
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background.card, paddingHorizontal: 20 },
  list: { flex: 1 },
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
  summaryCard: {
    marginTop: 8,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.input,
    gap: 4,
  },
  summaryTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: c.text.primary,
  },
  summaryMeta: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
  },
  sectionHeader: {
    marginTop: 18,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.secondary,
  },
  linkAction: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.brand.primary,
  },
  emptyHint: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.text.secondary,
  },
  teamRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  teamChip: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.card,
    maxWidth: "100%",
  },
  teamChipTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: c.text.primary,
  },
  teamChipMeta: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: c.text.secondary,
  },
  memberCard: {
    marginTop: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.card,
    gap: 6,
  },
  memberTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  memberMain: { flex: 1, minWidth: 0 },
  memberName: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: c.text.primary,
  },
  memberPhone: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
  },
  memberMeta: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
  },
  memberVehicles: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: c.brand.primary,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusPending: { backgroundColor: c.status.warningBg },
  statusActive: { backgroundColor: c.status.successBg },
  statusLabel: { fontFamily: FontFamily.semiBold, fontSize: 11 },
  statusPendingLabel: { color: c.status.warningText },
  statusActiveLabel: { color: c.status.successText },
  emptyCard: {
    marginTop: 20,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: c.text.primary,
  },
  emptyCopy: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.text.secondary,
    textAlign: "center",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: c.background.overlay,
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    borderRadius: 16,
    backgroundColor: c.background.card,
    padding: 18,
    gap: 10,
  },
  modalTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 18,
    color: c.text.primary,
  },
  modalInput: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: c.text.primary,
  },
  modalSave: {
    marginTop: 4,
    minHeight: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.brand.primary,
  },
  modalSaveLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: c.text.onPrimary,
  },
});
