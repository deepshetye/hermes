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
  address: string;
  flat_no: string;
  landmark: string;
  city: string;
  pincode: string;
};

function toForm(b: Business): F {
  return {
    address: b.address,
    flat_no: b.flat_no,
    landmark: b.landmark,
    city: b.city,
    pincode: b.pincode,
  };
}

function toPatch(f: F): BusinessPatch {
  return {
    address: f.address.trim(),
    flat_no: f.flat_no.trim(),
    landmark: f.landmark.trim(),
    city: f.city.trim(),
    pincode: f.pincode.trim(),
  };
}

export function BusinessLocationScreen() {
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
    <SettingsScaffold title="Location" ready={ready} saving={saving} onSave={onSave}>
      {ready ? (
        <SectionCard title="Address">
          <Field label="Shop / Flat / Block no.">
            <TextField
              value={form.flat_no}
              onChangeText={(v) => set("flat_no", v)}
            />
          </Field>
          <Field label="Address">
            <TextField
              value={form.address}
              onChangeText={(v) => set("address", v)}
              placeholder="Street, area"
              multiline
            />
          </Field>
          <Field label="Landmark">
            <TextField
              value={form.landmark}
              onChangeText={(v) => set("landmark", v)}
            />
          </Field>
          <Field label="City">
            <TextField value={form.city} onChangeText={(v) => set("city", v)} />
          </Field>
          <Field label="Pincode">
            <TextField
              value={form.pincode}
              onChangeText={(v) => set("pincode", v)}
              keyboardType="numeric"
            />
          </Field>
        </SectionCard>
      ) : null}
    </SettingsScaffold>
  );
}
