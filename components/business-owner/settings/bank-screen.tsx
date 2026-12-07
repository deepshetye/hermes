import { router } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";

import {
  Field,
  SectionCard,
  TextField,
} from "@/components/business-owner/listing/form-kit";
import {
  SettingsScaffold,
  useBusinessForm,
} from "@/components/business-owner/settings/settings-scaffold";
import type { Business, BusinessPatch } from "@/lib/business";

type F = {
  account_holder_name: string;
  account_number: string;
  upi_id: string;
  ifsc_code: string;
  bank_name: string;
  bank_address: string;
};

function toForm(b: Business): F {
  return {
    account_holder_name: b.account_holder_name,
    account_number: b.account_number,
    upi_id: b.upi_id,
    ifsc_code: b.ifsc_code,
    bank_name: b.bank_name,
    bank_address: b.bank_address,
  };
}

function toPatch(f: F): BusinessPatch {
  return {
    account_holder_name: f.account_holder_name.trim(),
    account_number: f.account_number.trim(),
    upi_id: f.upi_id.trim(),
    ifsc_code: f.ifsc_code.trim().toUpperCase(),
    bank_name: f.bank_name.trim(),
    bank_address: f.bank_address.trim(),
  };
}

export function BusinessBankScreen() {
  const { ready, form, set, save } = useBusinessForm(toForm);
  const [saving, setSaving] = useState(false);

  const onSave = async () => {
    setSaving(true);
    try {
      await save(toPatch(form));
      router.back();
    } catch (e) {
      Alert.alert("Couldn’t save", (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsScaffold title="Bank details" ready={ready} saving={saving} onSave={onSave}>
      {ready ? (
        <SectionCard title="Payout account">
          <Field label="Account holder name">
            <TextField
              value={form.account_holder_name}
              onChangeText={(v) => set("account_holder_name", v)}
            />
          </Field>
          <Field label="Account number">
            <TextField
              value={form.account_number}
              onChangeText={(v) => set("account_number", v)}
              keyboardType="numeric"
            />
          </Field>
          <Field label="UPI ID">
            <TextField
              value={form.upi_id}
              onChangeText={(v) => set("upi_id", v)}
              placeholder="name@bank"
            />
          </Field>
          <Field label="IFSC code">
            <TextField
              value={form.ifsc_code}
              onChangeText={(v) => set("ifsc_code", v)}
            />
          </Field>
          <Field label="Bank name">
            <TextField
              value={form.bank_name}
              onChangeText={(v) => set("bank_name", v)}
            />
          </Field>
          <Field label="Bank address">
            <TextField
              value={form.bank_address}
              onChangeText={(v) => set("bank_address", v)}
              multiline
            />
          </Field>
        </SectionCard>
      ) : null}
    </SettingsScaffold>
  );
}
