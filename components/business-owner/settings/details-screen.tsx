import { router } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";

import {
  Field,
  KeywordsField,
  SectionCard,
  TextField,
  ToggleField,
} from "@/components/business-owner/listing/form-kit";
import {
  SettingsScaffold,
  useBusinessForm,
} from "@/components/business-owner/settings/settings-scaffold";
import type { Business, BusinessPatch } from "@/lib/business";

type F = {
  name: string;
  description: string;
  website: string;
  insta_username: string;
  email: string;
  contact_number: string;
  whatsapp_same_contact: boolean;
  whatsapp_number: string;
  gst_no: string;
  pan_no: string;
  keywords: string[];
  home_delivery: boolean;
  delivery_charges: string;
  free_delivery_above: string;
};

function toForm(b: Business): F {
  return {
    name: b.name,
    description: b.description,
    website: b.website,
    insta_username: b.insta_username,
    email: b.email,
    contact_number: b.contact_number,
    whatsapp_same_contact: b.whatsapp_same_contact,
    whatsapp_number: b.whatsapp_number,
    gst_no: b.gst_no,
    pan_no: b.pan_no,
    keywords: b.keywords,
    home_delivery: b.home_delivery,
    delivery_charges: b.delivery_charges != null ? String(b.delivery_charges) : "",
    free_delivery_above:
      b.free_delivery_above != null ? String(b.free_delivery_above) : "",
  };
}

function toPatch(f: F): BusinessPatch {
  return {
    name: f.name.trim(),
    description: f.description.trim(),
    website: f.website.trim(),
    insta_username: f.insta_username.trim(),
    email: f.email.trim(),
    contact_number: f.contact_number.trim(),
    whatsapp_same_contact: f.whatsapp_same_contact,
    whatsapp_number: f.whatsapp_same_contact ? "" : f.whatsapp_number.trim(),
    gst_no: f.gst_no.trim().toUpperCase(),
    pan_no: f.pan_no.trim().toUpperCase(),
    keywords: f.keywords,
    home_delivery: f.home_delivery,
    delivery_charges:
      f.home_delivery && f.delivery_charges.trim()
        ? Number(f.delivery_charges)
        : null,
    free_delivery_above:
      f.home_delivery && f.free_delivery_above.trim()
        ? Number(f.free_delivery_above)
        : null,
  };
}

export function BusinessDetailsScreen() {
  const { ready, form, set, save } = useBusinessForm(toForm);
  const [saving, setSaving] = useState(false);

  const onSave = async () => {
    if (!form.name.trim()) return Alert.alert("Missing info", "Add your business name.");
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
    <SettingsScaffold title="Business details" ready={ready} saving={saving} onSave={onSave}>
      {ready ? (
        <>
          <SectionCard title="Business">
            <Field label="Business name" required>
              <TextField value={form.name} onChangeText={(v) => set("name", v)} />
            </Field>
            <Field label="Description">
              <TextField
                value={form.description}
                onChangeText={(v) => set("description", v)}
                placeholder="A short line about your business"
                multiline
              />
            </Field>
            <Field label="Website">
              <TextField
                value={form.website}
                onChangeText={(v) => set("website", v)}
                placeholder="https://…"
              />
            </Field>
            <Field label="Instagram username">
              <TextField
                value={form.insta_username}
                onChangeText={(v) => set("insta_username", v)}
                placeholder="@yourbusiness"
              />
            </Field>
            <Field label="Keywords" hint="Up to 5 — helps buyers find you">
              <KeywordsField
                values={form.keywords}
                onChange={(v) => set("keywords", v)}
              />
            </Field>
          </SectionCard>

          <SectionCard title="Contact">
            <Field label="Contact number">
              <TextField
                value={form.contact_number}
                onChangeText={(v) => set("contact_number", v)}
                keyboardType="numeric"
              />
            </Field>
            <ToggleField
              label="WhatsApp same as contact"
              value={form.whatsapp_same_contact}
              onValueChange={(v) => set("whatsapp_same_contact", v)}
            />
            {!form.whatsapp_same_contact ? (
              <Field label="WhatsApp number">
                <TextField
                  value={form.whatsapp_number}
                  onChangeText={(v) => set("whatsapp_number", v)}
                  keyboardType="numeric"
                />
              </Field>
            ) : null}
            <Field label="Email">
              <TextField
                value={form.email}
                onChangeText={(v) => set("email", v)}
                keyboardType="email-address"
                placeholder="you@business.com"
              />
            </Field>
          </SectionCard>

          <SectionCard title="Tax">
            <Field label="GST number">
              <TextField value={form.gst_no} onChangeText={(v) => set("gst_no", v)} />
            </Field>
            <Field label="PAN number">
              <TextField value={form.pan_no} onChangeText={(v) => set("pan_no", v)} />
            </Field>
          </SectionCard>

          <SectionCard title="Delivery">
            <ToggleField
              label="Home delivery"
              subtitle="Offer delivery to customers"
              value={form.home_delivery}
              onValueChange={(v) => set("home_delivery", v)}
            />
            {form.home_delivery ? (
              <>
                <Field label="Delivery charges">
                  <TextField
                    value={form.delivery_charges}
                    onChangeText={(v) => set("delivery_charges", v)}
                    keyboardType="numeric"
                    prefix="₹"
                  />
                </Field>
                <Field label="Free delivery above">
                  <TextField
                    value={form.free_delivery_above}
                    onChangeText={(v) => set("free_delivery_above", v)}
                    keyboardType="numeric"
                    prefix="₹"
                  />
                </Field>
              </>
            ) : null}
          </SectionCard>
        </>
      ) : null}
    </SettingsScaffold>
  );
}
