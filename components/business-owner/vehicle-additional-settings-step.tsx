import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { StyleSheet, Switch, Text, TextInput, View } from "react-native";

import { HF } from "@/components/business-owner/host-forms-theme";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";

export type VehicleAdditionalSettings = {
  fastagIncluded: boolean;
  doorstepDeliveryEnabled: boolean;
  deliveryChargePerKm: string;
  securityDeposit: string;
};

type Props = {
  settings: VehicleAdditionalSettings;
  onChange: (patch: Partial<VehicleAdditionalSettings>) => void;
  showFastag: boolean;
};

function SettingToggleRow({
  title,
  subtitle,
  value,
  onValueChange,
}: {
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
}) {
  return (
    <View style={s.toggleRow}>
      <View style={s.toggleCopy}>
        <Text style={s.toggleTitle}>{title}</Text>
        <Text style={s.toggleSub}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: c.ui.switchTrackOff, true: HF.accent }}
        thumbColor={c.ui.switchThumb}
        ios_backgroundColor={c.ui.switchTrackOff}
      />
    </View>
  );
}

function AmountField({
  label,
  value,
  onChangeText,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  hint?: string;
}) {
  return (
    <View style={s.amountField}>
      <Text style={s.amountLabel}>{label}</Text>
      {hint ? <Text style={s.amountHint}>{hint}</Text> : null}
      <View style={s.amountInputRow}>
        <MaterialIcons name="currency-rupee" size={18} color={HF.accentDeep} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={HF.textSubtle}
          keyboardType="number-pad"
          style={s.amountInput}
        />
      </View>
    </View>
  );
}

export function VehicleAdditionalSettingsStep({
  settings,
  onChange,
  showFastag,
}: Props) {
  return (
    <View style={s.root}>
      <Text style={s.lead}>
        Optional extras customers see on your listing — toll, delivery, and
        deposit details.
      </Text>

      <View style={s.card}>
        {showFastag ? (
          <>
            <SettingToggleRow
              title="FASTag included"
              subtitle="Vehicle has an active FASTag for highway tolls"
              value={settings.fastagIncluded}
              onValueChange={(fastagIncluded) => onChange({ fastagIncluded })}
            />
            <View style={s.divider} />
          </>
        ) : null}

        <SettingToggleRow
          title="Doorstep delivery"
          subtitle="Offer pickup and drop-off at the customer's location"
          value={settings.doorstepDeliveryEnabled}
          onValueChange={(doorstepDeliveryEnabled) =>
            onChange({ doorstepDeliveryEnabled })
          }
        />

        {settings.doorstepDeliveryEnabled ? (
          <AmountField
            label="Delivery charge per km"
            hint="Charged one-way from your branch to the customer"
            value={settings.deliveryChargePerKm}
            onChangeText={(deliveryChargePerKm) =>
              onChange({ deliveryChargePerKm })
            }
            placeholder="e.g. 15"
          />
        ) : null}
      </View>

      <View style={s.card}>
        <AmountField
          label="Security deposit"
          hint="Refundable amount collected before the trip starts"
          value={settings.securityDeposit}
          onChangeText={(securityDeposit) => onChange({ securityDeposit })}
          placeholder="e.g. 5000"
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { gap: 12 },
  lead: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: HF.textMuted,
  },
  card: {
    borderWidth: 1,
    borderColor: HF.border,
    borderRadius: 14,
    backgroundColor: HF.card,
    padding: 14,
    gap: 12,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
    color: HF.textSubtle,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: HF.border,
  },
  amountField: {
    gap: 4,
  },
  amountLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: HF.textMain,
  },
  amountHint: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    color: HF.textSubtle,
  },
  amountInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: HF.border,
    borderRadius: 12,
    backgroundColor: HF.innerWell,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  amountInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 16,
    color: HF.textMain,
    paddingVertical: 0,
  },
});
