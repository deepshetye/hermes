import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useConvex, useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import * as Haptics from "expo-haptics";
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  BranchLocationMapPicker,
  type BranchLocationValue,
} from "@/components/business-owner/branch-location-map-picker";
import { BookingOffersStep } from "@/components/business-owner/booking-offers-step";
import {
  VehicleAdditionalSettingsStep,
  type VehicleAdditionalSettings,
} from "@/components/business-owner/vehicle-additional-settings-step";
import {
  createEmptyVehiclePhotos,
} from "@/components/business-owner/vehicle-photo-slots";
import { VehiclePhotosStep } from "@/components/business-owner/vehicle-photos-step";
import {
  bookingOffersToDetails,
  createInitialBookingOffers,
  validateBookingOffers,
  type BookingOffersState,
} from "@/components/business-owner/booking-config";
import { HF } from "@/components/business-owner/host-forms-theme";
import { FontFamily } from "@/constants/fonts";
import {
  BIKE_VEHICLE_TYPE_OPTIONS,
  CAR_BODY_TYPE_OPTIONS,
  type BikeVehicleTypeId,
  type CarBodyTypeId,
} from "@/constants/vehicle-taxonomy";
import {
  hydrateVehicleForm,
  type HostVehicleEditRecord,
} from "@/lib/host-vehicle-form";
import { uploadVehiclePhotoSlots } from "@/lib/upload-vehicle-image";

type VehicleKind = "bike" | "car";
type BikeFuelType = "petrol" | "electric";
type BikeTransmission = "geared" | "non_geared";
type CarFuelType = "petrol" | "diesel" | "cng" | "electric";
type CarTransmission = "manual" | "automatic";

type StepId =
  | "type"
  | "details"
  | "bikeSpecs"
  | "carSpecs"
  | "photos"
  | "booking"
  | "settings"
  | "location";

const STEP_LABELS: Record<StepId, string> = {
  type: "Vehicle type",
  details: "Vehicle details",
  bikeSpecs: "Bike specifications",
  carSpecs: "Car specifications",
  photos: "Vehicle photos",
  booking: "Booking & pricing",
  settings: "Additional settings",
  location: "Location",
};

function buildSteps(vehicleKind: VehicleKind | null): StepId[] {
  const steps: StepId[] = ["type", "details"];
  if (vehicleKind === "bike") {
    steps.push("bikeSpecs");
  } else if (vehicleKind === "car") {
    steps.push("carSpecs");
  }
  steps.push("photos", "booking", "settings", "location");
  return steps;
}

const INITIAL_ADDITIONAL_SETTINGS: VehicleAdditionalSettings = {
  fastagIncluded: false,
  doorstepDeliveryEnabled: false,
  deliveryChargePerKm: "",
  securityDeposit: "",
};

function parseNum(s: string): number | undefined {
  const t = s.trim();
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

type FieldGroupPosition = "single" | "first" | "middle" | "last";

export type FormFieldProps = {
  label: string;
  /** Shown under the header inside grouped fields; falls back to `leftHelp` when grouped. */
  description?: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  keyboardType?: "default" | "number-pad" | "decimal-pad";
  autoCapitalize?: "none" | "characters";
  icon?: keyof typeof MaterialIcons.glyphMap;
  leftHelp?: string;
  rightHelp?: string;
  error?: string;
  editable?: boolean;
  groupPosition?: FieldGroupPosition;
  inGroup?: boolean;
  /** Rendered inside the grouped cell below the input (e.g. preset chips). */
  footer?: ReactNode;
};

function FormField({
  label,
  description,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  autoCapitalize,
  icon,
  leftHelp,
  rightHelp,
  error,
  editable = true,
  groupPosition = "single",
  inGroup = false,
  footer,
}: FormFieldProps) {
  const [focused, setFocused] = useState(false);
  const hasHelper = !!(error || leftHelp || rightHelp);
  const helperOutside = !inGroup && hasHelper;
  const spacerOutside = !inGroup && !hasHelper;

  const surface = editable ? HF.card : HF.innerWell;
  const borderColor = error ? HF.danger : focused ? HF.accentDeep : HF.border;
  const zIndex = error ? 40 : focused ? 40 : 0;

  const isLastInGroup =
    inGroup && (groupPosition === "last" || groupPosition === "single");

  // if (inGroup) {
  //   const metaText = error ?? description ?? leftHelp;
  //   const blockStyle = [styles.fieldBlock, styles.fieldBlockInGroup];
  //   const ringStyle = [
  //     styles.groupedRowInner,
  //     {
  //       backgroundColor: surface,
  //       borderColor: error ? HF.danger : focused ? HF.textMain : HF.border,
  //     },
  //     (focused || !!error) && { zIndex: 2 },
  //   ];

  //   return (
  //     <View style={blockStyle}>
  //       <View style={ringStyle}>
  //         <Text style={styles.groupedTitleBlock} numberOfLines={4}>
  //           <Text style={styles.groupedTitleMain}>{label}</Text>
  //           {metaText ? (
  //             <Text
  //               style={[
  //                 styles.groupedTitleParen,
  //                 error ? styles.helperError : undefined,
  //               ]}
  //             >
  //               {" "}
  //               ({metaText})
  //             </Text>
  //           ) : null}
  //         </Text>
  //         <View style={styles.groupedTypingRow}>
  //           <TextInput
  //             value={value}
  //             onChangeText={onChangeText}
  //             placeholder={placeholder}
  //             placeholderTextColor={HF.textSubtle}
  //             keyboardType={keyboardType}
  //             autoCapitalize={autoCapitalize}
  //             editable={editable}
  //             onFocus={() => setFocused(true)}
  //             onBlur={() => setFocused(false)}
  //             style={styles.groupedFieldInput}
  //           />
  //           {icon ? (
  //             <MaterialIcons
  //               name={icon}
  //               size={18}
  //               color={HF.textSubtle}
  //               style={styles.groupedIconRight}
  //             />
  //           ) : null}
  //         </View>
  //         {rightHelp ? (
  //           <Text style={styles.groupedRightHelp} numberOfLines={2}>
  //             {rightHelp}
  //           </Text>
  //         ) : null}
  //         {footer ? <View style={styles.groupedFooter}>{footer}</View> : null}
  //       </View>
  //       {!isLastInGroup ? <View style={styles.groupedHairline} /> : null}
  //     </View>
  //   );
  // }

  const shellStyle = [
    styles.fieldShell,
    { borderColor, zIndex, backgroundColor: surface },
    styles.shellSingle,
    groupPosition === "single" && styles.shellSingle,
    groupPosition === "first" && styles.shellFirst,
    groupPosition === "middle" && styles.shellMiddle,
    groupPosition === "last" && styles.shellLast,
  ];

  const blockStyle = inGroup ? {} : [styles.fieldBlockInGroup];

  return (
    <View style={blockStyle}>
      <View style={shellStyle}>
        <Text style={styles.fieldLabelInside}>{label}</Text>
        <View style={styles.fieldInputRow}>
          {icon ? (
            <MaterialIcons
              name={icon}
              size={18}
              color={HF.textSubtle}
              style={styles.fieldIcon}
            />
          ) : null}
          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={HF.textSubtle}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            editable={editable}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={styles.fieldInput}
          />
        </View>
      </View>
      {helperOutside ? (
        <View style={styles.helperRow}>
          <Text
            style={[styles.helperLeft, error ? styles.helperError : undefined]}
            numberOfLines={2}
          >
            {error ?? leftHelp ?? ""}
          </Text>
          <Text style={styles.helperRight} numberOfLines={1}>
            {rightHelp ?? ""}
          </Text>
        </View>
      ) : spacerOutside ? (
        <View style={styles.helperSpacer} />
      ) : null}
    </View>
  );
}

function GroupedFields({ children }: { children: ReactNode }) {
  const raw = Children.toArray(children).filter(
    isValidElement,
  ) as ReactElement<FormFieldProps>[];
  const n = raw.length;
  if (n === 0) return null;
  return (
    <View style={styles.groupedWrap}>
      {raw.map((child, i) => {
        const pos: FieldGroupPosition =
          n === 1
            ? "single"
            : i === 0
              ? "first"
              : i === n - 1
                ? "last"
                : "middle";
        const k = child.key ?? `gf-${i}`;
        return (
          <Fragment key={String(k)}>
            {cloneElement(child, { groupPosition: pos, inGroup: true })}
          </Fragment>
        );
      })}
    </View>
  );
}

function FormSectionTitle({ title }: { title: string }) {
  return (
    <View style={styles.sectionTitleWrap}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

function FormStepProgress({
  stepIndex,
  totalSteps,
}: {
  stepIndex: number;
  totalSteps: number;
}) {
  const progress = useSharedValue((stepIndex + 1) / totalSteps);

  useEffect(() => {
    progress.value = withTiming((stepIndex + 1) / totalSteps, {
      duration: 320,
    });
  }, [progress, stepIndex, totalSteps]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View style={styles.progressTrack}>
      <Animated.View style={[styles.progressFill, fillStyle]} />
    </View>
  );
}

function SpecOptionRow<T extends string>({
  label,
  options,
  value,
  onChange,
  wrap = false,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
  wrap?: boolean;
}) {
  return (
    <View style={styles.bikeOptionBlock}>
      <Text style={styles.bikeOptionLabel}>{label}</Text>
      <View style={[styles.segRow, wrap && styles.segRowWrap]}>
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => onChange(opt.id)}
              style={[
                styles.segBtn,
                wrap && styles.segBtnWrap,
                active && styles.segBtnActive,
              ]}
            >
              <Text style={[styles.segLabel, active && styles.segLabelActive]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function VehicleTypeOption({
  kind,
  selected,
  onPress,
}: {
  kind: VehicleKind;
  selected: boolean;
  onPress: () => void;
}) {
  const isBike = kind === "bike";
  return (
    <Pressable
      onPress={onPress}
      style={[styles.typeCard, selected && styles.typeCardSelected]}
    >
      <View
        style={[styles.typeIconWrap, selected && styles.typeIconWrapSelected]}
      >
        <MaterialIcons
          name={isBike ? "two-wheeler" : "directions-car"}
          size={28}
          color={selected ? HF.accentText : HF.accentDeep}
        />
      </View>
      <Text style={[styles.typeTitle, selected && styles.typeTitleSelected]}>
        {isBike ? "Bike" : "Car"}
      </Text>
      <Text style={styles.typeSub}>
        {isBike
          ? "Two-wheelers & scooters for your fleet"
          : "Cars for self-drive rentals"}
      </Text>
      {selected ? (
        <MaterialIcons
          name="check-circle"
          size={22}
          color={HF.accentDeep}
          style={styles.typeCheck}
        />
      ) : null}
    </Pressable>
  );
}

export function AddVehicleFormModal({
  visible,
  onClose,
  sessionToken,
  vehicleId: resumeVehicleId,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  sessionToken: string | null;
  /** When set, loads a pending draft and resumes the flow. */
  vehicleId?: string | null;
  onCreated?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const convex = useConvex();
  const savePending = useMutation(anyApi.hostVehicles.savePending);
  const publishVehicle = useMutation(anyApi.hostVehicles.publish);
  const draftRecord = useQuery(
    anyApi.hostVehicles.getForEdit,
    visible && sessionToken && resumeVehicleId
      ? { token: sessionToken, vehicleId: resumeVehicleId as never }
      : "skip",
  ) as HostVehicleEditRecord | null | undefined;

  const [stepIndex, setStepIndex] = useState(0);
  const [vehicleKind, setVehicleKind] = useState<VehicleKind | null>(null);
  const [bikeName, setBikeName] = useState("");
  const [modelVariant, setModelVariant] = useState("");
  const [registration, setRegistration] = useState("");
  const [year, setYear] = useState("");
  const [engineCc, setEngineCc] = useState("");
  const [bikeVehicleType, setBikeVehicleType] =
    useState<BikeVehicleTypeId | null>(null);
  const [bikeFuelType, setBikeFuelType] = useState<BikeFuelType | null>(null);
  const [bikeTransmission, setBikeTransmission] =
    useState<BikeTransmission | null>(null);
  const [carBodyType, setCarBodyType] = useState<CarBodyTypeId | null>(null);
  const [carFuelType, setCarFuelType] = useState<CarFuelType | null>(null);
  const [carTransmission, setCarTransmission] =
    useState<CarTransmission | null>(null);
  const [seatingCapacity, setSeatingCapacity] = useState("");
  const [bookingOffers, setBookingOffers] = useState<BookingOffersState>(
    createInitialBookingOffers,
  );
  const [vehiclePhotos, setVehiclePhotos] = useState(createEmptyVehiclePhotos);
  const [imageStorageIds, setImageStorageIds] = useState(createEmptyVehiclePhotos);
  const [draftVehicleId, setDraftVehicleId] = useState<string | null>(null);
  const [additionalSettings, setAdditionalSettings] =
    useState<VehicleAdditionalSettings>(INITIAL_ADDITIONAL_SETTINGS);
  const [branchLocation, setBranchLocation] = useState<BranchLocationValue | null>(
    null,
  );
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceIntervalKm, setMaintenanceIntervalKm] = useState("");
  const [currentOdometerKm, setCurrentOdometerKm] = useState("");
  const [saving, setSaving] = useState(false);

  const reset = useCallback(() => {
    setStepIndex(0);
    setVehicleKind(null);
    setBikeName("");
    setModelVariant("");
    setRegistration("");
    setYear("");
    setEngineCc("");
    setBikeVehicleType(null);
    setBikeFuelType(null);
    setBikeTransmission(null);
    setCarBodyType(null);
    setCarFuelType(null);
    setCarTransmission(null);
    setSeatingCapacity("");
    setBookingOffers(createInitialBookingOffers());
    setVehiclePhotos(createEmptyVehiclePhotos());
    setImageStorageIds(createEmptyVehiclePhotos());
    setDraftVehicleId(null);
    setAdditionalSettings(INITIAL_ADDITIONAL_SETTINGS);
    setBranchLocation(null);
    setMaintenanceEnabled(false);
    setMaintenanceIntervalKm("");
    setCurrentOdometerKm("");
    setSaving(false);
  }, []);

  useEffect(() => {
    if (!visible) return;
    if (!resumeVehicleId) reset();
  }, [visible, resumeVehicleId, reset]);

  const hydratedDraftIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!visible) {
      hydratedDraftIdRef.current = null;
    }
  }, [visible]);

  useEffect(() => {
    if (!visible || !draftRecord || resumeVehicleId == null) return;
    if (hydratedDraftIdRef.current === draftRecord._id) return;
    hydratedDraftIdRef.current = draftRecord._id;
    const hydrated = hydrateVehicleForm(draftRecord);
    setDraftVehicleId(hydrated.vehicleId);
    setStepIndex(hydrated.stepIndex);
    setVehicleKind(hydrated.vehicleKind);
    setBikeName(hydrated.bikeName);
    setModelVariant(hydrated.modelVariant);
    setRegistration(hydrated.registration);
    setYear(hydrated.year);
    setEngineCc(hydrated.engineCc);
    setBikeVehicleType(hydrated.bikeVehicleType);
    setBikeFuelType(hydrated.bikeFuelType);
    setBikeTransmission(hydrated.bikeTransmission);
    setCarBodyType(hydrated.carBodyType);
    setCarFuelType(hydrated.carFuelType);
    setCarTransmission(hydrated.carTransmission);
    setSeatingCapacity(hydrated.seatingCapacity);
    setBookingOffers(hydrated.bookingOffers);
    setVehiclePhotos(hydrated.vehiclePhotos);
    setImageStorageIds(hydrated.imageStorageIds);
    setAdditionalSettings(hydrated.additionalSettings);
    setBranchLocation(hydrated.branchLocation);
    setMaintenanceEnabled(hydrated.maintenanceEnabled);
    setMaintenanceIntervalKm(hydrated.maintenanceIntervalKm);
    setCurrentOdometerKm(hydrated.currentOdometerKm);
  }, [visible, draftRecord, resumeVehicleId]);

  const steps = useMemo(() => buildSteps(vehicleKind), [vehicleKind]);
  const currentStepId = steps[stepIndex] ?? steps[0];
  const isLastStep = stepIndex >= steps.length - 1;
  const isFirstStep = stepIndex === 0;

  useEffect(() => {
    setStepIndex((i) => Math.min(i, Math.max(0, steps.length - 1)));
  }, [steps.length]);

  const buildDetailsPayload = useCallback(
    (storageIds: string[]) => {
      const y = parseNum(year);
      const booking = bookingOffersToDetails(
        bookingOffers,
        engineCc.trim() || undefined,
      );

      return {
        vehicleKind: vehicleKind ?? undefined,
        bikeVehicleType:
          vehicleKind === "bike" ? (bikeVehicleType ?? undefined) : undefined,
        bikeFuelType:
          vehicleKind === "bike" ? (bikeFuelType ?? undefined) : undefined,
        bikeTransmission:
          vehicleKind === "bike" ? (bikeTransmission ?? undefined) : undefined,
        carBodyType:
          vehicleKind === "car" ? (carBodyType ?? undefined) : undefined,
        carFuelType:
          vehicleKind === "car" ? (carFuelType ?? undefined) : undefined,
        carTransmission:
          vehicleKind === "car" ? (carTransmission ?? undefined) : undefined,
        seatingCapacity:
          vehicleKind === "car" ? parseNum(seatingCapacity) : undefined,
        modelVariant: modelVariant.trim() || undefined,
        year: y,
        branchAddress: branchLocation?.address,
        branchLatitude: branchLocation?.latitude,
        branchLongitude: branchLocation?.longitude,
        branchLabel: branchLocation?.address,
        maintenanceEnabled: maintenanceEnabled || undefined,
        maintenanceIntervalKm: parseNum(maintenanceIntervalKm),
        currentOdometerKm: parseNum(currentOdometerKm),
        imageStorageIds: storageIds,
        fastagIncluded:
          vehicleKind === "car" ? additionalSettings.fastagIncluded : undefined,
        deliveryAvailable:
          additionalSettings.doorstepDeliveryEnabled || undefined,
        deliveryChargePerKm: additionalSettings.doorstepDeliveryEnabled
          ? parseNum(additionalSettings.deliveryChargePerKm)
          : undefined,
        securityDeposit: parseNum(additionalSettings.securityDeposit),
        draftStepIndex: stepIndex,
        draftStepId: currentStepId,
        ...booking,
      };
    },
    [
      bikeVehicleType,
      bikeFuelType,
      bikeTransmission,
      carBodyType,
      carFuelType,
      carTransmission,
      seatingCapacity,
      bookingOffers,
      additionalSettings,
      vehicleKind,
      branchLocation,
      currentOdometerKm,
      engineCc,
      maintenanceEnabled,
      maintenanceIntervalKm,
      modelVariant,
      year,
      stepIndex,
      currentStepId,
    ],
  );

  const syncUploadedStorageIds = useCallback(
    (storageIds: string[]) => {
      const nextIds = createEmptyVehiclePhotos();
      let compact = 0;
      for (let i = 0; i < vehiclePhotos.length; i++) {
        if (vehiclePhotos[i] && storageIds[compact]) {
          nextIds[i] = storageIds[compact];
          compact += 1;
        }
      }
      setImageStorageIds(nextIds);
      return storageIds;
    },
    [vehiclePhotos],
  );

  const uploadPhotosIfNeeded = useCallback(async () => {
    if (!sessionToken) return [] as string[];
    const storageIds = await uploadVehiclePhotoSlots(
      convex,
      sessionToken,
      vehiclePhotos,
      imageStorageIds,
    );
    return syncUploadedStorageIds(storageIds);
  }, [convex, imageStorageIds, sessionToken, syncUploadedStorageIds, vehiclePhotos]);

  const persistDraft = useCallback(
    async (options?: { exitAfter?: boolean; nextStepIndex?: number }) => {
      if (!sessionToken) {
        Alert.alert("Sign in required", "Please sign in again to save progress.");
        return null;
      }
      if (
        !draftVehicleId &&
        (!vehicleKind || !bikeName.trim() || !registration.trim())
      ) {
        return null;
      }
      const saveStepIndex = options?.nextStepIndex ?? stepIndex;
      const saveStepId = steps[saveStepIndex] ?? currentStepId;
      setSaving(true);
      try {
        const storageIds = await uploadPhotosIfNeeded();
        const id = await savePending({
          token: sessionToken,
          vehicleId: (draftVehicleId ?? undefined) as never,
          title: bikeName.trim() || undefined,
          registration: registration.trim() || undefined,
          details: {
            ...buildDetailsPayload(storageIds),
            draftStepIndex: saveStepIndex,
            draftStepId: saveStepId,
          },
          draftStepIndex: saveStepIndex,
          draftStepId: saveStepId,
        });
        setDraftVehicleId(id);
        if (options?.exitAfter) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          onCreated?.();
          reset();
          onClose();
        }
        return id;
      } catch (e) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert(
          "Could not save",
          e instanceof Error ? e.message : "Try again.",
        );
        return null;
      } finally {
        setSaving(false);
      }
    },
    [
      bikeName,
      buildDetailsPayload,
      currentStepId,
      draftVehicleId,
      onClose,
      onCreated,
      registration,
      reset,
      savePending,
      sessionToken,
      stepIndex,
      steps,
      uploadPhotosIfNeeded,
      vehicleKind,
    ],
  );

  /** Pending drafts only after vehicle type + details (step 2) are complete. */
  const canSaveDraft = useMemo(() => {
    if (draftVehicleId) return true;
    if (!vehicleKind || !bikeName.trim() || !registration.trim()) return false;
    const detailsIndex = steps.indexOf("details");
    return detailsIndex >= 0 && stepIndex > detailsIndex;
  }, [bikeName, draftVehicleId, registration, stepIndex, steps, vehicleKind]);

  const onSubmit = useCallback(async () => {
    if (!sessionToken) {
      Alert.alert("Sign in required", "Please sign in again to add a vehicle.");
      return;
    }
    const title = bikeName.trim();
    const reg = registration.trim();
    if (!title || !reg) {
      Alert.alert(
        "Missing fields",
        vehicleKind === "car"
          ? "Vehicle name and registration are required."
          : "Bike name and registration are required.",
      );
      return;
    }
    if (!vehicleKind) {
      Alert.alert("Select vehicle type", "Choose bike or car to continue.");
      return;
    }
    const bookingCheck = validateBookingOffers(bookingOffers);
    if (!bookingCheck.ok) {
      Alert.alert(bookingCheck.title, bookingCheck.message);
      return;
    }
    if (!branchLocation?.address?.trim()) {
      Alert.alert(
        "Location",
        "Set branch location on the map before adding this vehicle.",
      );
      return;
    }
    if (maintenanceEnabled) {
      const iv = parseNum(maintenanceIntervalKm);
      const od = parseNum(currentOdometerKm);
      if (iv == null || iv <= 0 || od == null || od < 0) {
        Alert.alert(
          "Maintenance",
          "Enter maintenance interval and current odometer (km).",
        );
        return;
      }
    }
    try {
      setSaving(true);
      const storageIds = await uploadPhotosIfNeeded();
      if (!storageIds.length) {
        Alert.alert(
          "Cover photo required",
          "Add a cover photo before publishing your listing.",
        );
        return;
      }
      await publishVehicle({
        token: sessionToken,
        vehicleId: (draftVehicleId ?? undefined) as never,
        title,
        registration: reg,
        details: buildDetailsPayload(storageIds),
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onCreated?.();
      reset();
      onClose();
    } catch (e) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        "Could not add vehicle",
        e instanceof Error ? e.message : "Try again.",
      );
    } finally {
      setSaving(false);
    }
  }, [
    bikeName,
    bookingOffers,
    branchLocation,
    buildDetailsPayload,
    draftVehicleId,
    maintenanceEnabled,
    publishVehicle,
    reset,
    uploadPhotosIfNeeded,
    maintenanceIntervalKm,
    currentOdometerKm,
    onClose,
    onCreated,
    registration,
    sessionToken,
    vehicleKind,
  ]);

  const validateStep = useCallback(
    (stepId: StepId): boolean => {
      switch (stepId) {
        case "type":
          if (!vehicleKind) {
            Alert.alert(
              "Select vehicle type",
              "Choose bike or car to continue.",
            );
            return false;
          }
          return true;
        case "details": {
          if (!bikeName.trim() || !registration.trim()) {
            Alert.alert(
              "Missing fields",
              vehicleKind === "car"
                ? "Vehicle name and registration are required."
                : "Bike name and registration are required.",
            );
            return false;
          }
          return true;
        }
        case "bikeSpecs": {
          if (!bikeVehicleType || !bikeFuelType || !bikeTransmission) {
            Alert.alert(
              "Bike specifications",
              "Select type, fuel, and transmission to continue.",
            );
            return false;
          }
          const cc = parseNum(engineCc);
          if (cc == null || cc <= 0) {
            Alert.alert("Engine CC", "Enter engine CC for this bike.");
            return false;
          }
          return true;
        }
        case "carSpecs": {
          if (!carBodyType || !carFuelType || !carTransmission) {
            Alert.alert(
              "Car specifications",
              "Select type, fuel, and transmission to continue.",
            );
            return false;
          }
          const seats = parseNum(seatingCapacity);
          if (seats == null || seats < 2 || seats > 20) {
            Alert.alert(
              "Seating capacity",
              "Enter seating capacity (2–20 seats).",
            );
            return false;
          }
          return true;
        }
        case "photos": {
          if (!vehiclePhotos[0]) {
            Alert.alert(
              "Cover photo required",
              "Add a cover photo — it's the first image customers see in search.",
            );
            return false;
          }
          return true;
        }
        case "booking": {
          const result = validateBookingOffers(bookingOffers);
          if (!result.ok) {
            Alert.alert(result.title, result.message);
            return false;
          }
          return true;
        }
        case "settings": {
          if (additionalSettings.doorstepDeliveryEnabled) {
            const charge = parseNum(additionalSettings.deliveryChargePerKm);
            if (charge == null || charge < 0) {
              Alert.alert(
                "Delivery charge",
                "Enter delivery charge per km, or turn off doorstep delivery.",
              );
              return false;
            }
          }
          const deposit = additionalSettings.securityDeposit.trim();
          if (deposit) {
            const amount = parseNum(deposit);
            if (amount == null || amount < 0) {
              Alert.alert(
                "Security deposit",
                "Enter a valid security deposit amount, or leave it blank.",
              );
              return false;
            }
          }
          return true;
        }
        case "location": {
          if (!branchLocation?.address?.trim()) {
            Alert.alert(
              "Location",
              "Move the map to set your branch pickup location.",
            );
            return false;
          }
          return true;
        }
        default:
          return true;
      }
    },
    [
      bikeName,
      bikeVehicleType,
      bikeFuelType,
      bikeTransmission,
      carBodyType,
      carFuelType,
      carTransmission,
      seatingCapacity,
      bookingOffers,
      vehiclePhotos,
      additionalSettings,
      engineCc,
      branchLocation,
      registration,
      vehicleKind,
    ],
  );

  const goNext = useCallback(() => {
    if (!validateStep(currentStepId)) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const nextIndex = Math.min(stepIndex + 1, steps.length - 1);
    const leavingDetails = currentStepId === "details";
    setStepIndex(nextIndex);
    if (leavingDetails || canSaveDraft) {
      void persistDraft({ nextStepIndex: nextIndex });
    }
  }, [
    canSaveDraft,
    currentStepId,
    persistDraft,
    stepIndex,
    steps.length,
    validateStep,
  ]);

  const handleClose = useCallback(() => {
    if (saving) return;
    if (!canSaveDraft) {
      reset();
      onClose();
      return;
    }
    Alert.alert(
      "Save your progress?",
      "You can finish adding this vehicle later from the Vehicles tab.",
      [
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            reset();
            onClose();
          },
        },
        {
          text: "Save & exit",
          onPress: () => {
            void persistDraft({ exitAfter: true });
          },
        },
        { text: "Cancel", style: "cancel" },
      ],
    );
  }, [canSaveDraft, onClose, persistDraft, reset, saving]);

  const goBack = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  const vehicleLabel = vehicleKind === "car" ? "Car" : "Bike";
  const nameFieldLabel =
    vehicleKind === "car" ? "Vehicle name *" : "Brand name *";
  const namePlaceholder =
    vehicleKind === "car" ? "e.g. Hyundai" : "e.g. Royal Enfield";

  const renderStepContent = () => {
    switch (currentStepId) {
      case "type":
        return (
          <View style={styles.section}>
            <Text style={styles.helpMuted}>
              What are you adding to your fleet?
            </Text>
            <VehicleTypeOption
              kind="bike"
              selected={vehicleKind === "bike"}
              onPress={() => setVehicleKind("bike")}
            />
            <VehicleTypeOption
              kind="car"
              selected={vehicleKind === "car"}
              onPress={() => setVehicleKind("car")}
            />
          </View>
        );
      case "details":
        return (
          <View style={styles.section}>
            <GroupedFields>
              <FormField
                label={nameFieldLabel}
                value={bikeName}
                onChangeText={setBikeName}
                placeholder={namePlaceholder}
                icon={vehicleKind === "car" ? "directions-car" : "two-wheeler"}
                description="Shown to customers"
              />
              <FormField
                label="Model / variant"
                value={modelVariant}
                onChangeText={setModelVariant}
                placeholder={
                  vehicleKind === "car"
                    ? "e.g. SX(O) Diesel AT"
                    : "e.g. Classic 350"
                }
                icon={vehicleKind === "car" ? "directions-car" : "two-wheeler"}
              />
              <FormField
                label="Registration number *"
                value={registration}
                onChangeText={(t) => setRegistration(t.toUpperCase())}
                placeholder="e.g. GJ01AB1234"
                icon="pin"
                autoCapitalize="characters"
                description="As on RC"
              />
              <FormField
                label="Year"
                value={year}
                onChangeText={setYear}
                placeholder="e.g. 2023"
                icon="calendar-today"
                keyboardType="number-pad"
              />
            </GroupedFields>
          </View>
        );
      case "bikeSpecs":
        return (
          <View style={styles.section}>
            <Text style={styles.helpMuted}>
              Fuel, transmission, and engine size for this bike.
            </Text>
            <View style={styles.sectionCard}>
              <SpecOptionRow
                label="Type *"
                options={[...BIKE_VEHICLE_TYPE_OPTIONS]}
                value={bikeVehicleType}
                onChange={setBikeVehicleType}
              />
              <SpecOptionRow
                label="Fuel type *"
                options={[
                  { id: "petrol", label: "Petrol" },
                  { id: "electric", label: "Electric" },
                ]}
                value={bikeFuelType}
                onChange={setBikeFuelType}
              />
              <SpecOptionRow
                label="Transmission *"
                options={[
                  { id: "geared", label: "Geared" },
                  { id: "non_geared", label: "Non geared" },
                ]}
                value={bikeTransmission}
                onChange={setBikeTransmission}
              />
            </View>
            <FormField
              label="Engine CC *"
              value={engineCc}
              onChangeText={setEngineCc}
              placeholder="e.g. 110, 125, 150"
              icon="speed"
              keyboardType="number-pad"
              leftHelp="Quick presets below"
            />
            <View style={styles.chipRow}>
              {["110", "125", "150", "200"].map((c) => (
                <Pressable
                  key={c}
                  style={[styles.chip, engineCc === c && styles.chipSelected]}
                  onPress={() => setEngineCc(c)}
                >
                  <Text
                    style={[
                      styles.chipLabel,
                      engineCc === c && styles.chipLabelSelected,
                    ]}
                  >
                    {c}cc
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        );
      case "carSpecs":
        return (
          <View style={styles.section}>
            <Text style={styles.helpMuted}>
              Fuel, transmission, and seating for this car.
            </Text>
            <View style={styles.sectionCard}>
              <SpecOptionRow
                label="Type *"
                wrap
                options={[...CAR_BODY_TYPE_OPTIONS]}
                value={carBodyType}
                onChange={setCarBodyType}
              />
              <SpecOptionRow
                label="Fuel type *"
                wrap
                options={[
                  { id: "petrol", label: "Petrol" },
                  { id: "diesel", label: "Diesel" },
                  { id: "cng", label: "CNG" },
                  { id: "electric", label: "Electric" },
                ]}
                value={carFuelType}
                onChange={setCarFuelType}
              />
              <SpecOptionRow
                label="Transmission *"
                options={[
                  { id: "manual", label: "Manual" },
                  { id: "automatic", label: "Automatic" },
                ]}
                value={carTransmission}
                onChange={setCarTransmission}
              />
            </View>
            <FormField
              label="Seating capacity *"
              value={seatingCapacity}
              onChangeText={setSeatingCapacity}
              placeholder="e.g. 5"
              icon="event-seat"
              keyboardType="number-pad"
              description="Number of seats including driver"
            />
            <View style={styles.chipRow}>
              {["4", "5", "6", "7"].map((n) => (
                <Pressable
                  key={n}
                  style={[
                    styles.chip,
                    seatingCapacity === n && styles.chipSelected,
                  ]}
                  onPress={() => setSeatingCapacity(n)}
                >
                  <Text
                    style={[
                      styles.chipLabel,
                      seatingCapacity === n && styles.chipLabelSelected,
                    ]}
                  >
                    {n} seats
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        );
      case "photos":
        return (
          <View style={styles.section}>
            <VehiclePhotosStep
              photos={vehiclePhotos}
              onChange={setVehiclePhotos}
              vehicleLabel={vehicleLabel}
            />
          </View>
        );
      case "booking":
        return (
          <View style={styles.section}>
            <BookingOffersStep
              offers={bookingOffers}
              onOffersChange={setBookingOffers}
            />
          </View>
        );
      case "settings":
        return (
          <View style={styles.section}>
            <VehicleAdditionalSettingsStep
              settings={additionalSettings}
              onChange={(patch) =>
                setAdditionalSettings((prev) => ({ ...prev, ...patch }))
              }
              showFastag={vehicleKind === "car"}
            />
          </View>
        );
      case "location":
        return (
          <View style={styles.section}>
            <Text style={styles.helpMuted}>
              Pan the map so the pin marks where customers pick up and drop off
              this vehicle. The address updates automatically.
            </Text>
            <BranchLocationMapPicker
              value={branchLocation}
              onChange={setBranchLocation}
            />
          </View>
        );
      default:
        return null;
    }
  };

  const handlePrimaryFooter = useCallback(() => {
    if (isLastStep) {
      if (!validateStep(currentStepId)) return;
      void onSubmit();
    } else {
      goNext();
    }
  }, [currentStepId, goNext, isLastStep, onSubmit, validateStep]);

  const isLoadingDraft =
    visible && resumeVehicleId != null && draftRecord === undefined;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <View style={[styles.root, { paddingTop: insets.top }]}>
        {isLoadingDraft ? (
          <View style={styles.loadingDraft}>
            <ActivityIndicator size="large" color={HF.textMain} />
            <Text style={styles.loadingDraftText}>Loading your draft…</Text>
          </View>
        ) : null}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Pressable style={styles.closeBtn} onPress={handleClose}>
              <MaterialIcons name="close" size={22} color={HF.textMain} />
            </Pressable>
            <Text style={styles.pageTitle}>Add vehicle</Text>
            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>
                {stepIndex + 1}/{steps.length}
              </Text>
            </View>
          </View>
          <FormStepProgress stepIndex={stepIndex} totalSteps={steps.length} />
          <Text style={styles.currentStepLabel}>{STEP_LABELS[currentStepId]}</Text>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: HF.card }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            style={{ flex: 1, backgroundColor: HF.card }}
            contentContainerStyle={{
              paddingHorizontal: 18,
              paddingTop: 4,
              paddingBottom: insets.bottom + 96,
              backgroundColor: HF.card,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={false}
          >
            {isLoadingDraft ? null : renderStepContent()}
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
            {canSaveDraft ? (
              <Pressable
                style={styles.saveExitLink}
                disabled={saving}
                onPress={() => void persistDraft({ exitAfter: true })}
              >
                <Text style={styles.saveExitLabel}>Save & continue later</Text>
              </Pressable>
            ) : null}
            <View style={styles.footerRow}>
              {!isFirstStep ? (
                <Pressable
                  style={styles.secondaryBtn}
                  disabled={saving}
                  onPress={goBack}
                >
                  <MaterialIcons
                    name="arrow-back"
                    size={20}
                    color={HF.textMain}
                  />
                  <Text style={styles.secondaryBtnLabel}>Back</Text>
                </Pressable>
              ) : null}
              <Pressable
                style={[styles.primaryBtn, saving && { opacity: 0.65 }]}
                disabled={saving}
                onPress={() => void handlePrimaryFooter()}
              >
                {saving ? (
                  <ActivityIndicator color={HF.accentText} />
                ) : (
                  <Text style={styles.primaryBtnLabel}>
                    {isLastStep
                      ? `Add ${vehicleKind ? vehicleLabel : "vehicle"}`
                      : "Continue"}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HF.card },
  loadingDraft: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: HF.card,
  },
  loadingDraftText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: HF.textMuted,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 12,
    backgroundColor: HF.card,
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: HF.closeBg,
    alignItems: "center",
    justifyContent: "center",
  },
  pageTitle: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    color: HF.textMain,
    letterSpacing: -0.4,
  },
  stepPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: HF.innerWell,
  },
  stepPillText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: HF.textMuted,
  },
  progressTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: HF.innerWell,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: HF.accent,
  },
  currentStepLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: HF.textMain,
  },
  typeCard: {
    position: "relative",
    borderWidth: 1,
    borderColor: HF.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    backgroundColor: HF.card,
  },
  typeCardSelected: {
    borderColor: HF.accentDeep,
    borderWidth: 2,
    backgroundColor: HF.accentSoft,
  },
  typeIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: HF.innerWell,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  typeIconWrapSelected: {
    backgroundColor: HF.accent,
  },
  typeTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: HF.textMain,
  },
  typeTitleSelected: {
    color: HF.accentDeep,
  },
  typeSub: {
    marginTop: 4,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: HF.textMuted,
  },
  typeCheck: {
    position: "absolute",
    top: 14,
    right: 14,
  },
  saveExitLink: {
    alignSelf: "center",
    paddingVertical: 8,
    marginBottom: 4,
  },
  saveExitLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: HF.accentDeep,
    textDecorationLine: "underline",
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: HF.border,
    backgroundColor: HF.card,
  },
  secondaryBtnLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: HF.textMain,
  },
  infoBanner: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    backgroundColor: HF.accentSoft,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: HF.accentSoftBorder,
    padding: 12,
    marginBottom: 14,
  },
  infoBannerText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 18,
    color: HF.textMuted,
  },
  sectionTitleWrap: {
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: HF.textMuted,
  },
  section: {
    marginBottom: 16,
  },
  sectionCard: {
    backgroundColor: HF.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: HF.border,
    padding: 14,
    marginBottom: 16,
  },
  bikeOptionBlock: {
    marginBottom: 14,
  },
  bikeOptionLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: HF.textMain,
    marginBottom: 8,
  },
  fieldBlock: {
    marginBottom: 10,
  },
  fieldBlockInGroup: {
    marginBottom: 0,
  },
  fieldShell: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
  },
  shellSingle: {},
  shellFirst: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  shellMiddle: {
    borderRadius: 0,
    // borderTopWidth: 0,
  },
  shellLast: {
    // borderTopWidth: 0,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  fieldLabelInside: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: HF.textMuted,
    marginBottom: 2,
  },
  fieldInputRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 22,
  },
  fieldIcon: { marginRight: 8 },
  fieldInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: HF.textMain,
    paddingVertical: 0,
    minHeight: 40,
  },
  helperRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 4,
    paddingHorizontal: 2,
    minHeight: 16,
  },
  helperLeft: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 11,
    lineHeight: 15,
    color: HF.textMuted,
  },
  helperRight: {
    maxWidth: "45%",
    fontFamily: FontFamily.medium,
    fontSize: 11,
    lineHeight: 15,
    color: HF.textMuted,
    textAlign: "right",
  },
  helperError: {
    color: HF.danger,
  },
  helperSpacer: {
    height: 6,
  },
  compactSpacer: {
    height: 10,
  },
  groupedWrap: {
    marginBottom: 0,
    // borderWidth: 1,
    // borderColor: HF.border,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: HF.card,
  },
  groupedRowInner: {
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  groupedHairline: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: HF.border,
    width: "100%",
  },
  groupedTitleBlock: {
    marginBottom: 8,
  },
  groupedTitleMain: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: HF.textMain,
  },
  groupedTitleParen: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: HF.textMuted,
  },
  groupedTypingRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 40,
  },
  groupedFieldInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: HF.textMain,
    paddingVertical: 0,
    minHeight: 40,
  },
  groupedIconRight: {
    marginLeft: 10,
  },
  groupedRightHelp: {
    marginTop: 8,
    fontFamily: FontFamily.medium,
    fontSize: 11,
    lineHeight: 15,
    color: HF.textMuted,
    textAlign: "right",
  },
  groupedFooter: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HF.border,
  },
  gridCell: {
    flex: 1,
    minWidth: "45%",
  },
  slabBlock: {
    marginBottom: 12,
  },
  helpMuted: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 18,
    color: HF.textMuted,
    marginBottom: 10,
  },
  segRow: { flexDirection: "row", gap: 8 },
  segRowWrap: { flexWrap: "wrap" },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: HF.innerWell,
    alignItems: "center",
  },
  segBtnWrap: {
    flex: 0,
    flexBasis: "47%",
    minWidth: "47%",
  },
  segBtnActive: { backgroundColor: HF.accent },
  segLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: HF.textMuted,
  },
  segLabelActive: { color: HF.accentText },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  chipRowEmbedded: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: HF.innerWell,
  },
  chipSelected: {
    backgroundColor: HF.border,
  },
  chipLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: HF.textMuted,
  },
  chipLabelSelected: {
    color: HF.textMain,
    fontFamily: FontFamily.semiBold,
  },
  inlineInfo: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    backgroundColor: HF.innerWell,
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  inlineInfoText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 17,
    color: HF.textMuted,
  },
  row2: { flexDirection: "row", gap: 10, marginTop: 4 },
  grid2: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 8 },
  removeSlab: {
    marginTop: 8,
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: HF.danger,
  },
  addSlabBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: HF.accent,
    borderRadius: 10,
    paddingVertical: 12,
    marginTop: 4,
  },
  addSlabLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: HF.accentText,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HF.border,
    backgroundColor: HF.card,
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: HF.accent,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  primaryBtnLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    lineHeight: 22,
    color: HF.accentText,
  },
});
