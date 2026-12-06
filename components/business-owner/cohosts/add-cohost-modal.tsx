import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import { shareCoHostInvite } from "@/lib/cohost-invite";
import {
  formatIndianPhone,
  normalizeIndianPhone,
  PHONE_DIGIT_LEN,
} from "@/lib/phone";

type VehicleRow = {
  _id: string;
  title: string;
  registration: string;
  branchKey: string;
  status: string;
};

type ManagerRow = {
  _id: string;
  displayName?: string;
  phone: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  orgName: string;
  inviterName: string;
  teams: Array<{ _id: string; name: string }>;
  branchGroups: Array<{ key: string; vehicleCount: number }>;
  allVehicles: VehicleRow[];
  managers: ManagerRow[];
  parentMemberId?: string;
  onCreated: () => void;
};

export function AddCoHostModal({
  visible,
  onClose,
  orgName,
  inviterName,
  teams,
  branchGroups,
  allVehicles,
  managers,
  parentMemberId: fixedParentId,
  onCreated,
}: Props) {
  const insets = useSafeAreaInsets();
  const { sessionToken } = useSession();
  const inviteCoHost = useMutation(anyApi.coHosts.inviteCoHost);

  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"manager" | "support">(
    fixedParentId ? "support" : "manager",
  );
  const [title, setTitle] = useState("");
  const [teamId, setTeamId] = useState<string | undefined>();
  const [parentMemberId, setParentMemberId] = useState<string | undefined>(
    fixedParentId,
  );
  const [selectedBranches, setSelectedBranches] = useState<Set<string>>(
    new Set(),
  );
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<Set<string>>(
    new Set(),
  );
  const [saving, setSaving] = useState(false);

  const digits = normalizeIndianPhone(phone);
  const lookup = useQuery(
    anyApi.coHosts.lookupPhone,
    sessionToken && digits.length === PHONE_DIGIT_LEN
      ? { token: sessionToken, phone: digits }
      : "skip",
  );

  useEffect(() => {
    if (!visible) {
      setPhone("");
      setRole(fixedParentId ? "support" : "manager");
      setTitle("");
      setTeamId(undefined);
      setParentMemberId(fixedParentId);
      setSelectedBranches(new Set());
      setSelectedVehicleIds(new Set());
    }
  }, [fixedParentId, visible]);

  const vehiclesByBranch = useMemo(() => {
    const map = new Map<string, VehicleRow[]>();
    for (const vehicle of allVehicles) {
      const list = map.get(vehicle.branchKey) ?? [];
      list.push(vehicle);
      map.set(vehicle.branchKey, list);
    }
    return map;
  }, [allVehicles]);

  const resolvedVehicleIds = useMemo(() => {
    const ids = new Set<string>();
    for (const key of selectedBranches) {
      for (const vehicle of vehiclesByBranch.get(key) ?? []) {
        ids.add(vehicle._id);
      }
    }
    for (const id of selectedVehicleIds) ids.add(id);
    return ids;
  }, [selectedBranches, selectedVehicleIds, vehiclesByBranch]);

  const toggleBranch = useCallback((key: string) => {
    setSelectedBranches((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const toggleVehicle = useCallback((id: string) => {
    setSelectedVehicleIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const onSave = useCallback(async () => {
    if (!sessionToken) return;
    if (digits.length !== PHONE_DIGIT_LEN) {
      Alert.alert("Phone required", "Enter a 10-digit mobile number.");
      return;
    }
    if (role === "support" && !parentMemberId) {
      Alert.alert("Manager required", "Select which manager this person supports.");
      return;
    }
    if (resolvedVehicleIds.size === 0) {
      Alert.alert(
        "Vehicles required",
        "Select at least one location or vehicle to manage.",
      );
      return;
    }

    setSaving(true);
    try {
      const branchKeys = [...selectedBranches];
      const vehicleIds = [...selectedVehicleIds].filter(
        (id) =>
          !branchKeys.some((key) =>
            (vehiclesByBranch.get(key) ?? []).some((v) => v._id === id),
          ),
      );

      const result = await inviteCoHost({
        token: sessionToken,
        phone: digits,
        role,
        title: title.trim() || undefined,
        teamId: teamId as never,
        parentMemberId: parentMemberId as never,
        branchKeys: branchKeys.length ? branchKeys : undefined,
        vehicleIds: vehicleIds.length ? (vehicleIds as never) : undefined,
        displayName: lookup?.found
          ? `${lookup.user?.firstName ?? ""} ${lookup.user?.lastName ?? ""}`.trim()
          : undefined,
      });

      onCreated();
      onClose();

      if (result.onPlatform) {
        Alert.alert(
          "Co-host added",
          lookup?.found
            ? `${lookup.user?.firstName} ${lookup.user?.lastName} can now manage the assigned vehicles in Business Owner mode.`
            : "They can manage assigned vehicles once they open the app.",
        );
      } else {
        Alert.alert(
          "Invite saved — not on Produx yet",
          "This person is not on Produx. Their access is saved and will activate when they sign up with this phone number. Share an invite so they know to join.",
          [
            { text: "Done", style: "cancel" },
            {
              text: "Share invite",
              onPress: () =>
                void shareCoHostInvite({
                  orgName: result.orgName,
                  inviterName,
                }),
            },
          ],
        );
      }
    } catch (error) {
      Alert.alert(
        "Could not add co-host",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }, [
    digits,
    inviteCoHost,
    inviterName,
    lookup,
    onClose,
    onCreated,
    parentMemberId,
    resolvedVehicleIds,
    role,
    selectedBranches,
    selectedVehicleIds,
    sessionToken,
    teamId,
    title,
    vehiclesByBranch,
  ]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Pressable hitSlop={12} onPress={onClose} style={styles.closeBtn}>
            <MaterialIcons name="close" size={22} color={c.text.primary} />
          </Pressable>
          <Text style={styles.title}>Add co-host</Text>
          <View style={styles.closeBtn} />
        </View>

        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.sectionLabel}>Phone number</Text>
          <TextInput
            value={phone}
            onChangeText={(t) => setPhone(normalizeIndianPhone(t))}
            placeholder="10-digit mobile number"
            placeholderTextColor={c.text.placeholder}
            keyboardType="phone-pad"
            maxLength={PHONE_DIGIT_LEN}
            style={styles.input}
          />
          {digits.length === PHONE_DIGIT_LEN ? (
            lookup === undefined ? (
              <View style={styles.lookupRow}>
                <ActivityIndicator size="small" color={c.brand.primary} />
                <Text style={styles.lookupText}>Checking Produx…</Text>
              </View>
            ) : lookup.found ? (
              <View style={styles.foundBanner}>
                <MaterialIcons name="check-circle" size={18} color={c.brand.primary} />
                <Text style={styles.foundText}>
                  {lookup.user?.firstName} {lookup.user?.lastName} is on Produx
                </Text>
              </View>
            ) : (
              <View style={styles.missingBanner}>
                <MaterialIcons name="info-outline" size={18} color={c.status.warningIcon} />
                <Text style={styles.missingText}>
                  Not on Produx yet. Save the invite and ask them to sign up with{" "}
                  {formatIndianPhone(digits)} before they can manage vehicles.
                </Text>
              </View>
            )
          ) : null}

          {!fixedParentId ? (
            <>
              <Text style={styles.sectionLabel}>Role</Text>
              <View style={styles.roleRow}>
                {(["manager", "support"] as const).map((value) => (
                  <Pressable
                    key={value}
                    style={[
                      styles.roleChip,
                      role === value && styles.roleChipActive,
                    ]}
                    onPress={() => setRole(value)}
                  >
                    <Text
                      style={[
                        styles.roleChipLabel,
                        role === value && styles.roleChipLabelActive,
                      ]}
                    >
                      {value === "manager" ? "Manager" : "Supporting"}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          {role === "support" ? (
            <>
              <Text style={styles.sectionLabel}>Reports to</Text>
              {managers.length === 0 ? (
                <Text style={styles.hint}>
                  Add a manager co-host first, then attach supporting staff.
                </Text>
              ) : (
                <View style={styles.chipWrap}>
                  {managers.map((manager) => (
                    <Pressable
                      key={manager._id}
                      style={[
                        styles.pickChip,
                        parentMemberId === manager._id && styles.pickChipActive,
                      ]}
                      onPress={() => setParentMemberId(manager._id)}
                    >
                      <Text
                        style={[
                          styles.pickChipLabel,
                          parentMemberId === manager._id &&
                            styles.pickChipLabelActive,
                        ]}
                      >
                        {manager.displayName || formatIndianPhone(manager.phone)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </>
          ) : null}

          <Text style={styles.sectionLabel}>Title (optional)</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Andheri branch manager"
            placeholderTextColor={c.text.placeholder}
            style={styles.input}
          />

          {teams.length > 0 ? (
            <>
              <Text style={styles.sectionLabel}>Location team (optional)</Text>
              <View style={styles.chipWrap}>
                <Pressable
                  style={[styles.pickChip, !teamId && styles.pickChipActive]}
                  onPress={() => setTeamId(undefined)}
                >
                  <Text
                    style={[
                      styles.pickChipLabel,
                      !teamId && styles.pickChipLabelActive,
                    ]}
                  >
                    None
                  </Text>
                </Pressable>
                {teams.map((team) => (
                  <Pressable
                    key={team._id}
                    style={[
                      styles.pickChip,
                      teamId === team._id && styles.pickChipActive,
                    ]}
                    onPress={() => setTeamId(team._id)}
                  >
                    <Text
                      style={[
                        styles.pickChipLabel,
                        teamId === team._id && styles.pickChipLabelActive,
                      ]}
                    >
                      {team.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          <Text style={styles.sectionLabel}>Vehicle access</Text>
          <Text style={styles.hint}>
            Assign by location for large fleets, or pick individual vehicles.
          </Text>

          {branchGroups.map((group) => {
            const selected = selectedBranches.has(group.key);
            return (
              <Pressable
                key={group.key}
                style={[styles.branchRow, selected && styles.branchRowActive]}
                onPress={() => toggleBranch(group.key)}
              >
                <MaterialIcons
                  name={selected ? "check-box" : "check-box-outline-blank"}
                  size={22}
                  color={selected ? c.brand.primary : c.text.tertiary}
                />
                <View style={styles.branchTextCol}>
                  <Text style={styles.branchTitle} numberOfLines={2}>
                    {group.key}
                  </Text>
                  <Text style={styles.branchMeta}>
                    {group.vehicleCount} vehicle
                    {group.vehicleCount === 1 ? "" : "s"}
                  </Text>
                </View>
              </Pressable>
            );
          })}

          {allVehicles.length > 0 ? (
            <>
              <Text style={[styles.sectionLabel, { marginTop: 16 }]}>
                Or pick vehicles
              </Text>
              {allVehicles.map((vehicle) => {
                const branchSelected = selectedBranches.has(vehicle.branchKey);
                const selected =
                  branchSelected || selectedVehicleIds.has(vehicle._id);
                return (
                  <Pressable
                    key={vehicle._id}
                    style={styles.vehicleRow}
                    disabled={branchSelected}
                    onPress={() => toggleVehicle(vehicle._id)}
                  >
                    <MaterialIcons
                      name={
                        selected ? "check-box" : "check-box-outline-blank"
                      }
                      size={20}
                      color={
                        branchSelected
                          ? c.text.disabled
                          : selected
                            ? c.brand.primary
                            : c.text.tertiary
                      }
                    />
                    <View style={styles.branchTextCol}>
                      <Text style={styles.vehicleTitle}>{vehicle.title}</Text>
                      <Text style={styles.branchMeta}>
                        {vehicle.registration} · {vehicle.branchKey}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </>
          ) : (
            <Text style={styles.hint}>
              Add vehicles to your fleet before assigning co-hosts.
            </Text>
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.selectionMeta}>
            {resolvedVehicleIds.size} vehicle
            {resolvedVehicleIds.size === 1 ? "" : "s"} selected
          </Text>
          <Pressable
            disabled={saving || allVehicles.length === 0}
            style={({ pressed }) => [
              styles.saveBtn,
              (saving || allVehicles.length === 0) && styles.saveBtnDisabled,
              pressed && !saving && styles.saveBtnPressed,
            ]}
            onPress={() => void onSave()}
          >
            {saving ? (
              <ActivityIndicator color={c.text.onPrimary} />
            ) : (
              <Text style={styles.saveLabel}>Save co-host</Text>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background.card },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 18,
    color: c.text.primary,
  },
  sectionLabel: {
    marginTop: 18,
    marginBottom: 8,
    marginHorizontal: 20,
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.secondary,
  },
  input: {
    marginHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FontFamily.medium,
    fontSize: 16,
    color: c.text.primary,
  },
  lookupRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    marginHorizontal: 20,
  },
  lookupText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
  },
  foundBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 10,
    marginHorizontal: 20,
    padding: 12,
    borderRadius: 12,
    backgroundColor: c.status.successBg,
  },
  foundText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.status.successText,
  },
  missingBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 10,
    marginHorizontal: 20,
    padding: 12,
    borderRadius: 12,
    backgroundColor: c.status.warningBg,
  },
  missingText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.status.warningText,
  },
  roleRow: {
    flexDirection: "row",
    gap: 8,
    marginHorizontal: 20,
  },
  roleChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
    alignItems: "center",
  },
  roleChipActive: {
    borderColor: c.brand.primary,
    backgroundColor: c.status.successBg,
  },
  roleChipLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: c.text.secondary,
  },
  roleChipLabelActive: {
    color: c.brand.primary,
    fontFamily: FontFamily.semiBold,
  },
  hint: {
    marginHorizontal: 20,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.text.secondary,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginHorizontal: 20,
  },
  pickChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border.default,
  },
  pickChipActive: {
    borderColor: c.brand.primary,
    backgroundColor: c.status.successBg,
  },
  pickChipLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
  },
  pickChipLabelActive: {
    color: c.brand.primary,
    fontFamily: FontFamily.semiBold,
  },
  branchRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginHorizontal: 20,
    marginTop: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
  },
  branchRowActive: {
    borderColor: c.brand.primary,
    backgroundColor: c.status.successBg,
  },
  branchTextCol: { flex: 1, minWidth: 0 },
  branchTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.primary,
  },
  branchMeta: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: c.text.secondary,
  },
  vehicleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginHorizontal: 20,
    marginTop: 8,
    paddingVertical: 8,
  },
  vehicleTitle: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: c.text.primary,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.border.default,
    backgroundColor: c.background.card,
    gap: 10,
  },
  selectionMeta: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
    textAlign: "center",
  },
  saveBtn: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.brand.primary,
  },
  saveBtnDisabled: { opacity: 0.55 },
  saveBtnPressed: { opacity: 0.92 },
  saveLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: c.text.onPrimary,
  },
});
