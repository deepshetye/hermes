import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Image } from "expo-image";
import { useConvex, useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  BranchLocationMapPicker,
  type BranchLocationValue,
} from "@/components/business-owner/branch-location-map-picker";
import { BookingOffersStep } from "@/components/business-owner/booking-offers-step";
import {
  bookingOffersToDetails,
  createInitialBookingOffers,
  validateBookingOffers,
  type BookingOffersState,
} from "@/components/business-owner/booking-config";
import {
  VehicleAdditionalSettingsStep,
  type VehicleAdditionalSettings,
} from "@/components/business-owner/vehicle-additional-settings-step";
import { VehicleDocumentsSection } from "@/components/business-owner/vehicle-documents-section";
import { VehiclePhotosStep } from "@/components/business-owner/vehicle-photos-step";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import {
  AVAILABILITY_BADGE,
  getCardAvailabilityStatus,
} from "@/lib/host-vehicle-status";
import {
  hydrateVehicleForm,
  type HostVehicleEditRecord,
} from "@/lib/host-vehicle-form";
import { uploadVehicleDocument } from "@/lib/upload-vehicle-document";
import { uploadVehiclePhotoSlots } from "@/lib/upload-vehicle-image";
import {
  primaryRateLabel,
  shortLocationLine,
  vehicleSpecLine,
} from "@/lib/vehicle-display";

const A = {
  bg: c.background.card,
  text: c.text.primary,
  textSecondary: c.text.secondary,
  border: c.border.default,
  surface: c.background.input,
  danger: c.status.errorText,
  dangerBg: c.status.errorBg,
  warnBg: c.ui.hostBlockedBg,
  warnText: c.ui.hostBlockedText,
};

function parseNum(s: string): number | undefined {
  const n = Number(s.trim());
  return Number.isFinite(n) ? n : undefined;
}

function Section({
  title,
  subtitle,
  children,
  onLayout,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onLayout?: (y: number) => void;
}) {
  return (
    <View
      style={styles.sectionBlock}
      onLayout={
        onLayout
          ? (e) => onLayout(e.nativeEvent.layout.y)
          : undefined
      }
    >
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSub}>{subtitle}</Text> : null}
      {children}
    </View>
  );
}

function ReadOnlyRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.readOnlyRow}>
      <Text style={styles.readOnlyLabel}>{label}</Text>
      <Text style={styles.readOnlyValue}>{value}</Text>
    </View>
  );
}

export function HostVehicleDetailScreen({ vehicleId }: { vehicleId: string }) {
  const insets = useSafeAreaInsets();
  const convex = useConvex();
  const { sessionToken } = useSession();

  const record = useQuery(
    anyApi.hostVehicles.getForEdit,
    sessionToken
      ? { token: sessionToken, vehicleId: vehicleId as never }
      : "skip",
  ) as
    | (HostVehicleEditRecord & {
        hasOngoingBooking?: boolean;
        rcUrl?: string | null;
        insuranceUrl?: string | null;
      })
    | null
    | undefined;

  const updatePublished = useMutation(anyApi.hostVehicles.updatePublished);
  const updateDocuments = useMutation(anyApi.hostVehicles.updateDocuments);
  const updateListing = useMutation(anyApi.hostVehicles.updateListing);
  const deleteVehicle = useMutation(anyApi.hostVehicles.deleteVehicle);

  const [title, setTitle] = useState("");
  const [modelVariant, setModelVariant] = useState("");
  const [bookingOffers, setBookingOffers] = useState<BookingOffersState>(
    createInitialBookingOffers(),
  );
  const [vehiclePhotos, setVehiclePhotos] = useState<(string | null)[]>([]);
  const [imageStorageIds, setImageStorageIds] = useState<(string | null)[]>([]);
  const [additionalSettings, setAdditionalSettings] =
    useState<VehicleAdditionalSettings>({
      fastagIncluded: false,
      doorstepDeliveryEnabled: false,
      deliveryChargePerKm: "",
      securityDeposit: "",
    });
  const [branchLocation, setBranchLocation] = useState<BranchLocationValue | null>(
    null,
  );
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceIntervalKm, setMaintenanceIntervalKm] = useState("");
  const [currentOdometerKm, setCurrentOdometerKm] = useState("");
  const [engineCc, setEngineCc] = useState("");
  const [vehicleKind, setVehicleKind] = useState<"bike" | "car" | null>(null);
  const [availableForBooking, setAvailableForBooking] = useState(true);
  const [rcPreview, setRcPreview] = useState<string | null>(null);
  const [insurancePreview, setInsurancePreview] = useState<string | null>(null);
  const [rcStorageId, setRcStorageId] = useState<string | null>(null);
  const [insuranceStorageId, setInsuranceStorageId] = useState<string | null>(
    null,
  );
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingDocs, setSavingDocs] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [documentsSectionY, setDocumentsSectionY] = useState(0);

  useEffect(() => {
    if (!record) return;
    const form = hydrateVehicleForm(record);
    setTitle(form.bikeName);
    setModelVariant(form.modelVariant);
    setBookingOffers(form.bookingOffers);
    setVehiclePhotos(form.vehiclePhotos);
    setImageStorageIds(form.imageStorageIds);
    setAdditionalSettings(form.additionalSettings);
    setBranchLocation(form.branchLocation);
    setMaintenanceEnabled(form.maintenanceEnabled);
    setMaintenanceIntervalKm(form.maintenanceIntervalKm);
    setCurrentOdometerKm(form.currentOdometerKm);
    setEngineCc(form.engineCc);
    setVehicleKind(form.vehicleKind);
    setAvailableForBooking(record.details?.availableForBooking !== false);
    setRcPreview(record.rcUrl ?? null);
    setInsurancePreview(record.insuranceUrl ?? null);
    setRcStorageId(record.details?.rcStorageId ?? null);
    setInsuranceStorageId(record.details?.insuranceStorageId ?? null);
    setHydrated(true);
  }, [record]);

  const isPending = record?.status === "pending";
  const badge = useMemo(() => {
    if (!record) return AVAILABILITY_BADGE.unavailable;
    const key = getCardAvailabilityStatus(
      {
        status: record.status,
        availableForBooking: record.details?.availableForBooking,
      },
      !!record.hasOngoingBooking,
    );
    return AVAILABILITY_BADGE[key];
  }, [record]);

  const specLine = useMemo(
    () => (record?.details ? vehicleSpecLine(record.details) : undefined),
    [record],
  );

  const rateLabel = useMemo(
    () => (record?.details ? primaryRateLabel(record.details) : undefined),
    [record],
  );

  const buildEditableDetails = useCallback(
    (storageIds: string[]) => {
      const booking = bookingOffersToDetails(
        bookingOffers,
        engineCc.trim() || undefined,
      );
      return {
        modelVariant: modelVariant.trim() || undefined,
        branchAddress: branchLocation?.address,
        branchLatitude: branchLocation?.latitude,
        branchLongitude: branchLocation?.longitude,
        branchLabel: branchLocation?.address,
        imageStorageIds: storageIds as never[],
        maintenanceEnabled: maintenanceEnabled || undefined,
        maintenanceIntervalKm: parseNum(maintenanceIntervalKm),
        currentOdometerKm: parseNum(currentOdometerKm),
        fastagIncluded:
          vehicleKind === "car" ? additionalSettings.fastagIncluded : undefined,
        deliveryAvailable:
          additionalSettings.doorstepDeliveryEnabled || undefined,
        deliveryChargePerKm: additionalSettings.doorstepDeliveryEnabled
          ? parseNum(additionalSettings.deliveryChargePerKm)
          : undefined,
        securityDeposit: parseNum(additionalSettings.securityDeposit),
        availableForBooking,
        ...booking,
      };
    },
    [
      additionalSettings,
      availableForBooking,
      bookingOffers,
      branchLocation,
      currentOdometerKm,
      engineCc,
      maintenanceEnabled,
      maintenanceIntervalKm,
      modelVariant,
      vehicleKind,
    ],
  );

  const saveListing = useCallback(async () => {
    if (!sessionToken || !record) return;
    const bookingCheck = validateBookingOffers(bookingOffers);
    if (!bookingCheck.ok) {
      Alert.alert(bookingCheck.title, bookingCheck.message);
      return;
    }
    if (!branchLocation?.address?.trim()) {
      Alert.alert("Location", "Set pickup location before saving.");
      return;
    }
    if (!title.trim()) {
      Alert.alert("Name", "Vehicle name is required.");
      return;
    }
    try {
      setSaving(true);
      const storageIds = await uploadVehiclePhotoSlots(
        convex,
        sessionToken,
        vehiclePhotos,
        imageStorageIds,
      );
      if (!storageIds.length) {
        Alert.alert("Photos", "Add at least a cover photo.");
        return;
      }
      await updatePublished({
        token: sessionToken,
        vehicleId: record._id as never,
        title: title.trim(),
        details: buildEditableDetails(storageIds),
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Saved", "Your listing has been updated.");
    } catch (e) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        "Could not save",
        e instanceof Error ? e.message : "Try again.",
      );
    } finally {
      setSaving(false);
    }
  }, [
    bookingOffers,
    branchLocation,
    buildEditableDetails,
    convex,
    imageStorageIds,
    record,
    sessionToken,
    title,
    updatePublished,
    vehiclePhotos,
  ]);

  const saveDocuments = useCallback(async () => {
    if (!sessionToken || !record) return;
    try {
      setSavingDocs(true);
      const nextRc = await uploadVehicleDocument(
        convex,
        sessionToken,
        rcPreview,
        rcStorageId,
      );
      const nextInsurance = await uploadVehicleDocument(
        convex,
        sessionToken,
        insurancePreview,
        insuranceStorageId,
      );
      await updateDocuments({
        token: sessionToken,
        vehicleId: record._id as never,
        rcStorageId:
          nextRc != null
            ? (nextRc as never)
            : rcPreview === null && rcStorageId
              ? null
              : undefined,
        insuranceStorageId:
          nextInsurance != null
            ? (nextInsurance as never)
            : insurancePreview === null && insuranceStorageId
              ? null
              : undefined,
      });
      if (nextRc) setRcStorageId(nextRc);
      else if (rcPreview === null) setRcStorageId(null);
      if (nextInsurance) setInsuranceStorageId(nextInsurance);
      else if (insurancePreview === null) setInsuranceStorageId(null);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Documents saved", "Vehicle documents have been updated.");
    } catch (e) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        "Could not save documents",
        e instanceof Error ? e.message : "Try again.",
      );
    } finally {
      setSavingDocs(false);
    }
  }, [
    convex,
    insurancePreview,
    insuranceStorageId,
    rcPreview,
    rcStorageId,
    record,
    sessionToken,
    updateDocuments,
  ]);

  const confirmDelete = useCallback(() => {
    if (!sessionToken || !record) return;
    Alert.alert(
      isPending ? "Discard draft?" : "Delete vehicle?",
      isPending
        ? "This draft will be permanently removed."
        : "This removes the listing from your fleet. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: isPending ? "Discard" : "Delete",
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                setDeleting(true);
                await deleteVehicle({
                  token: sessionToken,
                  vehicleId: record._id as never,
                });
                void Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success,
                );
                router.back();
              } catch (e) {
                void Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Error,
                );
                Alert.alert(
                  "Could not delete",
                  e instanceof Error ? e.message : "Try again.",
                );
              } finally {
                setDeleting(false);
              }
            })();
          },
        },
      ],
    );
  }, [deleteVehicle, isPending, record, sessionToken]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(business)/(tabs)/listings");
  };

  if (record === undefined || !hydrated) {
    return (
      <View style={[styles.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator color={A.text} />
      </View>
    );
  }

  if (!record) {
    return (
      <View style={[styles.centered, { paddingTop: insets.top }]}>
        <Text style={styles.missingTitle}>Vehicle not found</Text>
        <Pressable style={styles.secondaryBtn} onPress={goBack}>
          <Text style={styles.secondaryBtnText}>Back to vehicles</Text>
        </Pressable>
      </View>
    );
  }

  const coverUrl = record.details?.imageUrls?.[0];
  const rcMissing = !rcStorageId && !rcPreview;
  const shortLocation = shortLocationLine(record.details ?? {});
  const registration =
    record.registration && record.registration !== "DRAFT"
      ? record.registration
      : null;
  const summaryMeta = [registration, specLine].filter(Boolean).join(" · ");
  const summarySub = [shortLocation, rateLabel].filter(Boolean).join(" · ");

  const scrollToDocuments = () => {
    scrollRef.current?.scrollTo({
      y: Math.max(0, documentsSectionY + 8 - 8),
      animated: true,
    });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={goBack} hitSlop={8}>
          <MaterialIcons name="chevron-left" size={28} color={A.text} />
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>
          {isPending ? "Finish setup" : title || record.title}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{
            paddingBottom: insets.bottom + (isPending ? 24 : 100),
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.body}>
            <View style={styles.summaryCard}>
              <View style={styles.summaryThumb}>
                {coverUrl ? (
                  <Image
                    source={{ uri: coverUrl }}
                    style={styles.summaryThumbImage}
                    contentFit="cover"
                  />
                ) : (
                  <View style={styles.summaryThumbPlaceholder}>
                    <MaterialIcons
                      name={vehicleKind === "bike" ? "two-wheeler" : "directions-car"}
                      size={28}
                      color={c.text.tertiary}
                    />
                  </View>
                )}
              </View>
              <View style={styles.summaryContent}>
                <View style={styles.summaryTitleRow}>
                  <Text style={styles.summaryTitle} numberOfLines={2}>
                    {title || record.title}
                  </Text>
                  <View
                    style={[styles.statusPill, { backgroundColor: badge.bg }]}
                  >
                    <Text style={[styles.statusPillText, { color: badge.text }]}>
                      {badge.label}
                    </Text>
                  </View>
                </View>
                {summaryMeta ? (
                  <Text style={styles.summaryMeta} numberOfLines={1}>
                    {summaryMeta}
                  </Text>
                ) : null}
                {summarySub ? (
                  <Text style={styles.summarySub} numberOfLines={1}>
                    {summarySub}
                  </Text>
                ) : null}
                {!isPending && rcMissing ? (
                  <Pressable style={styles.rcChip} onPress={scrollToDocuments}>
                    <MaterialIcons
                      name="warning-amber"
                      size={14}
                      color={A.warnText}
                    />
                    <Text style={styles.rcChipText}>RC required — add below</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            {isPending ? (
              <>
                <View style={styles.pendingBanner}>
                  <MaterialIcons name="info-outline" size={18} color={A.warnText} />
                  <Text style={styles.pendingBannerText}>
                    Finish setup to publish this vehicle to customers.
                  </Text>
                </View>
                <View style={styles.pendingActions}>
                  <Pressable
                    style={styles.primaryBtn}
                    onPress={() => {
                      router.replace(
                        `/(business)/(tabs)/listings?resumeVehicleId=${record._id}`,
                      );
                    }}
                  >
                    <Text style={styles.primaryBtnText}>Continue setup</Text>
                  </Pressable>
                  <Pressable
                    style={styles.dangerOutlineBtn}
                    onPress={confirmDelete}
                    disabled={deleting}
                  >
                    <Text style={styles.dangerOutlineText}>
                      {deleting ? "Discarding…" : "Discard draft"}
                    </Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <View style={styles.listingRow}>
                  <Text style={styles.listingLabel}>
                    {availableForBooking ? "Accepting bookings" : "Paused"}
                  </Text>
                  <Switch
                    value={availableForBooking}
                    disabled={!!record.hasOngoingBooking}
                    onValueChange={(v) => {
                      setAvailableForBooking(v);
                      if (sessionToken) {
                        void updateListing({
                          token: sessionToken,
                          vehicleId: record._id as never,
                          availableForBooking: v,
                        });
                      }
                    }}
                    trackColor={{
                      false: c.ui.switchTrackOff,
                      true: c.brand.primary,
                    }}
                    thumbColor={c.ui.switchThumb}
                  />
                </View>
                {record.hasOngoingBooking ? (
                  <Text style={styles.toggleHint}>
                    Listing can be paused after the current ride ends.
                  </Text>
                ) : null}

                <Section title="Listing">
                  <View style={styles.sectionCard}>
                    <Text style={styles.fieldLabel}>Display name</Text>
                    <TextInput
                      value={title}
                      onChangeText={setTitle}
                      placeholder="e.g. Hyundai Creta"
                      placeholderTextColor={c.text.tertiary}
                      style={styles.input}
                    />
                    <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
                      Variant (optional)
                    </Text>
                    <TextInput
                      value={modelVariant}
                      onChangeText={setModelVariant}
                      placeholder="e.g. EX SO"
                      placeholderTextColor={c.text.tertiary}
                      style={styles.input}
                    />
                  </View>
                </Section>

                <Section title="Photos">
                  <VehiclePhotosStep
                    photos={vehiclePhotos}
                    onChange={setVehiclePhotos}
                    vehicleLabel={title || "vehicle"}
                  />
                </Section>

                <Section title="Pricing">
                  <View style={styles.sectionCard}>
                    <BookingOffersStep
                      offers={bookingOffers}
                      onOffersChange={setBookingOffers}
                    />
                  </View>
                </Section>

                <Section title="Pickup location">
                  <View style={styles.sectionCard}>
                    <BranchLocationMapPicker
                      value={branchLocation}
                      onChange={setBranchLocation}
                    />
                  </View>
                </Section>

                <Section title="Vehicle details">
                  <View style={styles.card}>
                    <ReadOnlyRow label="Registration" value={record.registration} />
                    <View style={styles.cardDivider} />
                    <ReadOnlyRow
                      label="Type"
                      value={vehicleKind === "car" ? "Car" : "Bike / scooter"}
                    />
                    {specLine ? (
                      <>
                        <View style={styles.cardDivider} />
                        <ReadOnlyRow label="Specifications" value={specLine} />
                      </>
                    ) : null}
                  </View>
                  <Text style={styles.supportNote}>
                    Contact support to change registration or factory specs.
                  </Text>
                </Section>

                <Section title="Extras">
                  <View style={styles.sectionCard}>
                    <VehicleAdditionalSettingsStep
                      settings={additionalSettings}
                      onChange={(patch) =>
                        setAdditionalSettings((prev) => ({ ...prev, ...patch }))
                      }
                      showFastag={vehicleKind === "car"}
                    />
                  </View>
                </Section>

                <Section
                  title="Documents"
                  onLayout={setDocumentsSectionY}
                >
                  <VehicleDocumentsSection
                    rcPreviewUri={rcPreview}
                    insurancePreviewUri={insurancePreview}
                    onRcChange={setRcPreview}
                    onInsuranceChange={setInsurancePreview}
                  />
                  <Pressable
                    style={[styles.secondaryBtn, { marginTop: 12 }]}
                    onPress={() => void saveDocuments()}
                    disabled={savingDocs}
                  >
                    {savingDocs ? (
                      <ActivityIndicator color={c.brand.primary} />
                    ) : (
                      <Text style={styles.secondaryBtnText}>Save documents</Text>
                    )}
                  </Pressable>
                </Section>

                <Section title="Danger zone">
                  <Pressable
                    style={styles.dangerBtn}
                    onPress={confirmDelete}
                    disabled={deleting}
                  >
                    <MaterialIcons name="delete-outline" size={20} color={A.danger} />
                    <Text style={styles.dangerBtnText}>
                      {deleting ? "Deleting…" : "Delete vehicle"}
                    </Text>
                  </Pressable>
                </Section>
              </>
            )}
          </View>
        </ScrollView>

        {!isPending ? (
          <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
            <Pressable
              style={[styles.primaryBtn, saving && { opacity: 0.65 }]}
              disabled={saving}
              onPress={() => void saveListing()}
            >
              {saving ? (
                <ActivityIndicator color={c.text.onPrimary} />
              ) : (
                <Text style={styles.primaryBtnText}>Save changes</Text>
              )}
            </Pressable>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: A.bg },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: A.bg,
    gap: 12,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: FontFamily.bold,
    fontSize: 17,
    color: A.text,
  },
  body: { paddingHorizontal: 20, paddingTop: 8 },
  summaryCard: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: A.border,
    backgroundColor: A.bg,
  },
  summaryThumb: {
    width: 88,
    height: 88,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: A.surface,
  },
  summaryThumbImage: { width: "100%", height: "100%" },
  summaryThumbPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryContent: { flex: 1, minWidth: 0, gap: 4 },
  summaryTitleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  summaryTitle: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 17,
    letterSpacing: -0.2,
    color: A.text,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPillText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
  },
  summaryMeta: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: A.textSecondary,
  },
  summarySub: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.tertiary,
  },
  rcChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: A.warnBg,
  },
  rcChipText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    color: A.warnText,
  },
  listingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: A.surface,
  },
  listingLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: A.textSecondary,
  },
  pendingBanner: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: A.warnBg,
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
  },
  pendingBannerText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: A.warnText,
  },
  pendingActions: { marginTop: 16, gap: 10 },
  sectionBlock: { marginTop: 24 },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: A.text,
    marginBottom: 10,
  },
  sectionSub: {
    marginTop: -6,
    marginBottom: 10,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: A.textSecondary,
  },
  sectionCard: {
    borderWidth: 1,
    borderColor: A.border,
    borderRadius: 12,
    padding: 14,
    backgroundColor: A.bg,
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: A.textSecondary,
    marginBottom: 6,
  },
  supportNote: {
    marginTop: 8,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 17,
    color: c.text.tertiary,
  },
  card: {
    borderWidth: 1,
    borderColor: A.border,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: A.bg,
  },
  readOnlyRow: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  readOnlyLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: A.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  readOnlyValue: {
    marginTop: 4,
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: A.text,
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: A.border,
    marginHorizontal: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: A.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: A.text,
    backgroundColor: A.surface,
  },
  toggleHint: {
    marginTop: 6,
    marginBottom: 4,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: A.textSecondary,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: A.border,
    backgroundColor: A.bg,
  },
  primaryBtn: {
    height: 50,
    borderRadius: 12,
    backgroundColor: c.brand.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    color: c.text.onPrimary,
  },
  secondaryBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: A.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: A.surface,
  },
  secondaryBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: c.brand.primary,
  },
  dangerOutlineBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.status.errorIcon,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: A.dangerBg,
  },
  dangerOutlineText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: A.danger,
  },
  dangerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.status.errorIcon,
    backgroundColor: A.dangerBg,
  },
  dangerBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: A.danger,
  },
  missingTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 18,
    color: A.text,
  },
});
