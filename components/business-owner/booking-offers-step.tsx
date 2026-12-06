import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import {
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  BOOKING_TYPE_CATALOG,
  type BookingOfferDraft,
  type BookingOffersState,
  type BookingTypeId,
} from "@/components/business-owner/booking-config";
import { HF } from "@/components/business-owner/host-forms-theme";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

const SWITCH_TRACK_OFF = c.ui.switchTrackOff;
const SWITCH_TRACK_ON = HF.accent;
const SWITCH_THUMB = c.ui.switchThumb;

function parseNum(s: string): number | undefined {
  const t = s.trim();
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

function MinMaxStepper({
  label,
  value,
  onChange,
  minLimit,
  maxLimit,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  minLimit: number;
  maxLimit: number;
}) {
  const n = parseNum(value) ?? minLimit;
  const bump = (delta: number) => {
    const next = Math.min(maxLimit, Math.max(minLimit, n + delta));
    onChange(String(next));
    void Haptics.selectionAsync();
  };
  return (
    <View style={s.stepperBlock}>
      <Text style={s.stepperLabel}>{label}</Text>
      <View style={s.stepperRow}>
        <Pressable
          style={s.stepperBtn}
          onPress={() => bump(-1)}
          accessibilityLabel={`Decrease ${label}`}
        >
          <MaterialIcons name="remove" size={20} color={HF.textMain} />
        </Pressable>
        <View style={s.stepperMid}>
          <TextInput
            value={value}
            onChangeText={onChange}
            keyboardType="number-pad"
            style={s.stepperInput}
            placeholderTextColor={HF.textSubtle}
          />
        </View>
        <Pressable
          style={s.stepperBtn}
          onPress={() => bump(1)}
          accessibilityLabel={`Increase ${label}`}
        >
          <MaterialIcons name="add" size={20} color={HF.textMain} />
        </Pressable>
      </View>
    </View>
  );
}

function PriceField({
  label,
  value,
  onChangeText,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
}) {
  return (
    <View style={s.priceField}>
      <Text style={s.configLabel}>{label}</Text>
      <View style={s.priceInputRow}>
        <MaterialIcons name="currency-rupee" size={18} color={HF.accentDeep} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={HF.textSubtle}
          keyboardType="decimal-pad"
          style={s.priceInput}
        />
      </View>
    </View>
  );
}

function BookingTypePickerCard({
  id,
  label,
  subtitle,
  icon,
  enabled,
  onToggle,
}: {
  id: BookingTypeId;
  label: string;
  subtitle: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      onPress={onToggle}
      style={[s.pickerCard, enabled && s.pickerCardOn]}
    >
      <View
        style={[s.pickerIconWrap, enabled && s.pickerIconWrapOn]}
      >
        <MaterialIcons
          name={icon}
          size={22}
          color={enabled ? HF.accentText : HF.accentDeep}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.pickerTitle, enabled && s.pickerTitleOn]}>
          {label}
        </Text>
        <Text style={s.pickerSub}>{subtitle}</Text>
      </View>
      <MaterialIcons
        name={enabled ? "check-circle" : "radio-button-unchecked"}
        size={24}
        color={enabled ? HF.accentDeep : HF.textSubtle}
      />
    </Pressable>
  );
}

function KmLimitsSection({
  meta,
  offer,
  onUpdate,
}: {
  meta: (typeof BOOKING_TYPE_CATALOG)[number];
  offer: BookingOfferDraft;
  onUpdate: (patch: Partial<BookingOfferDraft>) => void;
}) {
  const unitWord =
    meta.unitShort === "hr"
      ? "hour"
      : meta.unitShort === "day"
        ? "day"
        : meta.unitShort === "wk"
          ? "week"
          : "month";

  return (
    <View style={s.kmSection}>
      <Text style={s.kmSectionTitle}>Distance</Text>
      <View style={s.toggleCard}>
        <View style={s.toggleCopy}>
          <Text style={s.toggleTitle}>Unlimited km</Text>
          <Text style={s.toggleSub}>No km cap per {unitWord}</Text>
        </View>
        <Switch
          value={offer.unlimitedKm}
          onValueChange={(v) => onUpdate({ unlimitedKm: v })}
          trackColor={{ false: SWITCH_TRACK_OFF, true: SWITCH_TRACK_ON }}
          thumbColor={SWITCH_THUMB}
          ios_backgroundColor={SWITCH_TRACK_OFF}
        />
      </View>
      {!offer.unlimitedKm ? (
        <>
          <View style={s.priceField}>
            <Text style={s.configLabel}>{meta.includedKmLabel}</Text>
            <TextInput
              value={offer.includedKm}
              onChangeText={(t) => onUpdate({ includedKm: t })}
              placeholder={meta.includedKmPlaceholder}
              placeholderTextColor={HF.textSubtle}
              keyboardType="number-pad"
              style={s.inlineInput}
            />
          </View>
          <PriceField
            label="Extra km charge (₹/km)"
            value={offer.extraKmPrice}
            onChangeText={(t) => onUpdate({ extraKmPrice: t })}
            placeholder="e.g. 4 (use 0 if none)"
          />
        </>
      ) : null}
    </View>
  );
}

function OfferConfigCard({
  type,
  offer,
  onUpdate,
}: {
  type: BookingTypeId;
  offer: BookingOfferDraft;
  onUpdate: (patch: Partial<BookingOfferDraft>) => void;
}) {
  const meta = BOOKING_TYPE_CATALOG.find((m) => m.id === type)!;

  return (
    <View style={s.configCard}>
      <Text style={s.configCardTitle}>{meta.label}</Text>
      <View style={s.row2}>
        <MinMaxStepper
          label={`Min ${meta.unitLabel}`}
          value={offer.min}
          onChange={(v) => onUpdate({ min: v })}
          minLimit={meta.minLimit}
          maxLimit={meta.maxLimit}
        />
        <MinMaxStepper
          label={`Max ${meta.unitLabel}`}
          value={offer.max}
          onChange={(v) => onUpdate({ max: v })}
          minLimit={meta.minLimit}
          maxLimit={meta.maxLimit}
        />
      </View>
      <PriceField
        label={meta.priceLabel}
        value={offer.unitPrice}
        onChangeText={(t) => onUpdate({ unitPrice: t })}
        placeholder={meta.pricePlaceholder}
      />
      {type === "daily" ? (
        <PriceField
          label="Weekend rate (₹/day, optional)"
          value={offer.weekendUnitPrice}
          onChangeText={(t) => onUpdate({ weekendUnitPrice: t })}
          placeholder="Leave blank to use weekday rate"
        />
      ) : null}
      <KmLimitsSection meta={meta} offer={offer} onUpdate={onUpdate} />
    </View>
  );
}

export function BookingOffersStep({
  offers,
  onOffersChange,
}: {
  offers: BookingOffersState;
  onOffersChange: (next: BookingOffersState) => void;
}) {
  const enabled = BOOKING_TYPE_CATALOG.filter((m) => offers[m.id].enabled);
  const enabledCount = enabled.length;

  const toggleType = (id: BookingTypeId) => {
    const next = !offers[id].enabled;
    onOffersChange({
      ...offers,
      [id]: { ...offers[id], enabled: next },
    });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const updateOffer = (id: BookingTypeId, patch: Partial<BookingOfferDraft>) => {
    onOffersChange({
      ...offers,
      [id]: { ...offers[id], ...patch },
    });
  };

  return (
    <View style={s.root}>
      <Text style={s.lead}>
        Turn on every way customers can book this vehicle. Each type has its own
        duration limits, price, and km rules (included distance and extra km
        charge).
      </Text>

      <Text style={s.sectionHeading}>Booking types</Text>
      {BOOKING_TYPE_CATALOG.map((meta) => (
        <BookingTypePickerCard
          key={meta.id}
          id={meta.id}
          label={meta.label}
          subtitle={meta.subtitle}
          icon={meta.icon}
          enabled={offers[meta.id].enabled}
          onToggle={() => toggleType(meta.id)}
        />
      ))}

      {enabledCount > 0 ? (
        <>
          <Text style={[s.sectionHeading, { marginTop: 20 }]}>
            Pricing for selected types
          </Text>
          <Text style={s.configHint}>
            {enabledCount} type{enabledCount === 1 ? "" : "s"} enabled — set min /
            max booking length and prices below.
          </Text>
          {enabled.map((meta) => (
            <OfferConfigCard
              key={meta.id}
              type={meta.id}
              offer={offers[meta.id]}
              onUpdate={(patch) => updateOffer(meta.id, patch)}
            />
          ))}
        </>
      ) : (
        <View style={s.emptyHint}>
          <MaterialIcons name="touch-app" size={22} color={HF.textMuted} />
          <Text style={s.emptyHintText}>
            Select at least one booking type above to configure pricing.
          </Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { gap: 0 },
  lead: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: HF.textMuted,
    marginBottom: 16,
  },
  sectionHeading: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: HF.textMain,
    marginBottom: 10,
  },
  pickerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: HF.border,
    backgroundColor: HF.card,
    marginBottom: 8,
  },
  pickerCardOn: {
    borderColor: HF.accentDeep,
    borderWidth: 2,
    backgroundColor: HF.accentSoft,
  },
  pickerIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: HF.innerWell,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerIconWrapOn: {
    backgroundColor: HF.accent,
  },
  pickerTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: HF.textMain,
  },
  pickerTitleOn: { color: HF.accentDeep },
  pickerSub: {
    marginTop: 2,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: HF.textMuted,
  },
  configCard: {
    marginTop: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: HF.border,
    backgroundColor: HF.card,
    gap: 14,
  },
  configCardTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    color: HF.textMain,
    letterSpacing: -0.2,
  },
  configHint: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: HF.textMuted,
    marginBottom: 4,
  },
  kmSection: {
    marginTop: 2,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HF.border,
    gap: 12,
  },
  kmSectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: HF.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  toggleCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: HF.innerWell,
    borderWidth: 1,
    borderColor: HF.border,
  },
  toggleCopy: {
    flex: 1,
    gap: 2,
  },
  toggleTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: HF.textMain,
  },
  toggleSub: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
    color: HF.textMuted,
  },
  configLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: HF.textMuted,
    marginBottom: 6,
  },
  row2: { flexDirection: "row", gap: 10 },
  stepperBlock: { flex: 1 },
  stepperLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: HF.textMuted,
    marginBottom: 6,
  },
  stepperRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepperBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: HF.innerWell,
    borderWidth: 1,
    borderColor: HF.border,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperMid: {
    flex: 1,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HF.innerWell,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: HF.border,
  },
  stepperInput: {
    width: "100%",
    textAlign: "center",
    fontFamily: FontFamily.bold,
    fontSize: 17,
    color: HF.textMain,
    padding: 0,
    ...Platform.select({
      android: { includeFontPadding: false, textAlignVertical: "center" },
      default: {},
    }),
  },
  priceField: { gap: 0 },
  priceInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: HF.innerWell,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: HF.border,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  priceInput: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: HF.textMain,
    padding: 0,
  },
  inlineInput: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: HF.textMain,
    backgroundColor: HF.innerWell,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: HF.border,
    paddingHorizontal: 12,
    minHeight: 48,
    ...Platform.select({
      android: { textAlignVertical: "center" },
      default: { paddingVertical: 12 },
    }),
  },
  emptyHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    backgroundColor: HF.innerWell,
  },
  emptyHintText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: HF.textMuted,
  },
});
