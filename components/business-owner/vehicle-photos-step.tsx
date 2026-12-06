import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { HF } from "@/components/business-owner/host-forms-theme";
import {
  MAX_VEHICLE_PHOTOS,
  VEHICLE_PHOTO_SLOTS,
} from "@/components/business-owner/vehicle-photo-slots";
import { FontFamily } from "@/constants/fonts";
import {
  ensureCameraPermission,
  ensureMediaLibraryPermission,
} from "@/lib/ensure-media-permission";

type Props = {
  photos: (string | null)[];
  onChange: (next: (string | null)[]) => void;
  vehicleLabel: string;
};

const PHOTO_ASPECT: [number, number] = [16, 9];

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  aspect: PHOTO_ASPECT,
  quality: 0.85,
};

function applyPickedPhoto(
  photos: (string | null)[],
  index: number,
  uri: string,
  onChange: (next: (string | null)[]) => void,
) {
  void Haptics.selectionAsync();
  const next = [...photos];
  next[index] = uri;
  onChange(next);
}

export function VehiclePhotosStep({ photos, onChange, vehicleLabel }: Props) {
  const filledCount = photos.filter(Boolean).length;

  const takePhoto = async (index: number) => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Camera access",
        "Allow Produx to use your camera so you can take vehicle photos.",
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
    if (result.canceled || !result.assets[0]?.uri) return;
    applyPickedPhoto(photos, index, result.assets[0].uri, onChange);
  };

  const pickFromGallery = async (index: number) => {
    const allowed = await ensureMediaLibraryPermission();
    if (!allowed) return;

    const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    if (result.canceled || !result.assets[0]?.uri) return;
    applyPickedPhoto(photos, index, result.assets[0].uri, onChange);
  };

  const showPhotoOptions = (index: number) => {
    Alert.alert("Add photo", "Take a new photo or choose from your gallery.", [
      { text: "Take photo", onPress: () => void takePhoto(index) },
      { text: "Choose from gallery", onPress: () => void pickFromGallery(index) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const removePhoto = (index: number) => {
    void Haptics.selectionAsync();
    const next = [...photos];
    next[index] = null;
    onChange(next);
  };

  return (
    <View style={s.root}>
      <Text style={s.lead}>
        Add up to {MAX_VEHICLE_PHOTOS} photos of your {vehicleLabel.toLowerCase()}.
        The cover photo is what riders see first in search and on the listing page.
        All photos are cropped to 16:9.
      </Text>
      <Text style={s.counter}>
        {filledCount} of {MAX_VEHICLE_PHOTOS} added
      </Text>

      {VEHICLE_PHOTO_SLOTS.map((slot, index) => {
        const uri = photos[index];
        const isCover = index === 0;

        return (
          <View key={slot.id} style={s.slotCard}>
            <View style={s.slotHeader}>
              <View style={[s.slotIconWrap, isCover && s.slotIconWrapCover]}>
                <MaterialIcons
                  name={slot.icon}
                  size={18}
                  color={isCover ? HF.accentText : HF.accentDeep}
                />
              </View>
              <View style={s.slotMeta}>
                <View style={s.slotTitleRow}>
                  <Text style={s.slotLabel}>{slot.label}</Text>
                  {slot.required ? (
                    <View style={s.requiredPill}>
                      <Text style={s.requiredPillText}>Required</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={s.slotHint}>{slot.hint}</Text>
              </View>
            </View>

            <View style={[s.photoTile, uri && s.photoTileFilled]}>
              {uri ? (
                <>
                  <Pressable onPress={() => showPhotoOptions(index)}>
                    <Image
                      source={{ uri }}
                      style={s.photoPreview}
                      contentFit="cover"
                    />
                  </Pressable>
                  <Pressable
                    style={s.removeBtn}
                    hitSlop={8}
                    onPress={() => removePhoto(index)}
                  >
                    <MaterialIcons name="close" size={16} color={HF.textMain} />
                  </Pressable>
                </>
              ) : (
                <View style={s.photoActions}>
                  <Pressable
                    style={s.photoActionBtn}
                    onPress={() => void takePhoto(index)}
                  >
                    <MaterialIcons
                      name="photo-camera"
                      size={22}
                      color={HF.accentDeep}
                    />
                    <Text style={s.photoActionLabel}>Take photo</Text>
                  </Pressable>
                  <View style={s.photoActionDivider} />
                  <Pressable
                    style={s.photoActionBtn}
                    onPress={() => void pickFromGallery(index)}
                  >
                    <MaterialIcons
                      name="photo-library"
                      size={22}
                      color={HF.accentDeep}
                    />
                    <Text style={s.photoActionLabel}>Gallery</Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  root: { gap: 10 },
  lead: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: HF.textMuted,
  },
  counter: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: HF.accentDeep,
  },
  slotCard: {
    borderWidth: 1,
    borderColor: HF.border,
    borderRadius: 14,
    backgroundColor: HF.card,
    padding: 12,
    gap: 10,
  },
  slotHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  slotIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: HF.innerWell,
    alignItems: "center",
    justifyContent: "center",
  },
  slotIconWrapCover: {
    backgroundColor: HF.accent,
  },
  slotMeta: {
    flex: 1,
    gap: 2,
  },
  slotTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  slotLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: HF.textMain,
  },
  requiredPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: HF.accentSoft,
    borderWidth: 1,
    borderColor: HF.accentSoftBorder,
  },
  requiredPillText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 10,
    color: HF.accentDeep,
  },
  slotHint: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    color: HF.textSubtle,
  },
  photoTile: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: HF.border,
    borderStyle: "dashed",
    backgroundColor: HF.innerWell,
    overflow: "hidden",
    aspectRatio: 16 / 9,
  },
  photoTileFilled: {
    borderStyle: "solid",
  },
  photoPreview: {
    width: "100%",
    aspectRatio: 16 / 9,
  },
  photoActions: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
  },
  photoActionBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 16,
  },
  photoActionDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: HF.border,
    marginVertical: 12,
  },
  photoActionLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: HF.textMain,
  },
  removeBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: HF.white,
    borderWidth: 1,
    borderColor: HF.border,
    alignItems: "center",
    justifyContent: "center",
  },
});
