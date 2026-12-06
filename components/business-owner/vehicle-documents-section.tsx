import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { HF } from "@/components/business-owner/host-forms-theme";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { ensureMediaLibraryPermission } from "@/lib/ensure-media-permission";

type DocSlot = {
  key: "rc" | "insurance";
  title: string;
  subtitle: string;
  required?: boolean;
  previewUri: string | null;
  onChange: (uri: string | null) => void;
};

function DocumentRow({
  title,
  subtitle,
  required,
  previewUri,
  onChange,
}: Omit<DocSlot, "key">) {
  const pick = async () => {
    const allowed = await ensureMediaLibraryPermission();
    if (!allowed) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.9,
    });
    if (result.canceled || !result.assets[0]?.uri) return;
    void Haptics.selectionAsync();
    onChange(result.assets[0].uri);
  };

  const remove = () => {
    Alert.alert(
      "Remove document",
      `Remove ${title.toLowerCase()}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => onChange(null),
        },
      ],
    );
  };

  return (
    <View style={styles.row}>
      <View style={styles.rowHeader}>
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <Text style={styles.rowTitle}>{title}</Text>
            {required ? (
              <View style={styles.requiredBadge}>
                <Text style={styles.requiredBadgeText}>Required</Text>
              </View>
            ) : (
              <Text style={styles.optionalText}>Optional</Text>
            )}
          </View>
          <Text style={styles.rowSub}>{subtitle}</Text>
        </View>
      </View>

      {previewUri ? (
        <View style={styles.previewWrap}>
          <Image
            source={{ uri: previewUri }}
            style={styles.preview}
            contentFit="cover"
          />
          <View style={styles.previewActions}>
            <Pressable style={styles.previewBtn} onPress={() => void pick()}>
              <MaterialIcons name="edit" size={16} color={HF.textMain} />
              <Text style={styles.previewBtnText}>Replace</Text>
            </Pressable>
            <Pressable style={styles.previewBtnDanger} onPress={remove}>
              <MaterialIcons name="delete-outline" size={16} color={HF.danger} />
              <Text style={styles.previewBtnDangerText}>Remove</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable style={styles.uploadBox} onPress={() => void pick()}>
          <MaterialIcons name="upload-file" size={28} color={HF.textSubtle} />
          <Text style={styles.uploadLabel}>Upload {title}</Text>
          <Text style={styles.uploadHint}>Photo or scan of the document</Text>
        </Pressable>
      )}
    </View>
  );
}

export function VehicleDocumentsSection({
  rcPreviewUri,
  insurancePreviewUri,
  onRcChange,
  onInsuranceChange,
}: {
  rcPreviewUri: string | null;
  insurancePreviewUri: string | null;
  onRcChange: (uri: string | null) => void;
  onInsuranceChange: (uri: string | null) => void;
}) {
  return (
    <View style={styles.section}>
      <DocumentRow
        title="Registration certificate (RC)"
        subtitle="Needed for verification and compliance"
        required
        previewUri={rcPreviewUri}
        onChange={onRcChange}
      />
      <View style={styles.divider} />
      <DocumentRow
        title="Insurance"
        subtitle="Motor insurance policy document"
        previewUri={insurancePreviewUri}
        onChange={onInsuranceChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: c.background.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: HF.border,
    overflow: "hidden",
  },
  row: { padding: 14 },
  rowHeader: { marginBottom: 12 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  rowTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: HF.textMain,
  },
  requiredBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: c.status.errorBg,
  },
  requiredBadgeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    color: c.status.errorText,
  },
  optionalText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: HF.textSubtle,
  },
  rowSub: {
    marginTop: 4,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: HF.textMuted,
  },
  uploadBox: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: HF.border,
    borderRadius: 12,
    paddingVertical: 28,
    paddingHorizontal: 16,
    backgroundColor: HF.innerWell,
    gap: 6,
  },
  uploadLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: HF.textMain,
  },
  uploadHint: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: HF.textSubtle,
  },
  previewWrap: { gap: 10 },
  preview: {
    width: "100%",
    height: 160,
    borderRadius: 12,
    backgroundColor: HF.innerWell,
  },
  previewActions: { flexDirection: "row", gap: 10 },
  previewBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: HF.border,
    backgroundColor: c.background.card,
  },
  previewBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: HF.textMain,
  },
  previewBtnDanger: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.status.errorIcon,
    backgroundColor: c.status.errorBg,
  },
  previewBtnDangerText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: HF.danger,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: HF.border,
    marginHorizontal: 14,
  },
});
