import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Field, TextField } from "@/components/business-owner/listing/form-kit";
import { CategoryChecklist } from "@/components/business-owner/settings/category-checklist";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";
import {
  createBusinessDraft,
  fetchCategoryTree,
  updateBusiness,
  useMyBusiness,
  type BusinessPatch,
  type CategoryNode,
} from "@/lib/business";
import { switchAppMode } from "@/lib/switch-app-mode";

const STEPS = ["Basics", "Contact", "Location", "Review"] as const;

type Form = {
  name: string;
  category_ids: string[];
  description: string;
  contact_number: string;
  whatsapp_number: string;
  email: string;
  address: string;
  city: string;
  pincode: string;
};

const EMPTY: Form = {
  name: "",
  category_ids: [],
  description: "",
  contact_number: "",
  whatsapp_number: "",
  email: "",
  address: "",
  city: "",
  pincode: "",
};

export function BusinessSetupScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useSession();
  const { business, loading } = useMyBusiness();

  const [tree, setTree] = useState<CategoryNode[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    void fetchCategoryTree().then(setTree).catch(() => {});
  }, []);

  // Hydrate from an existing draft (resume), or prefill the phone for a fresh start.
  useEffect(() => {
    if (loading || hydrated) return;
    if (business) {
      setForm({
        name: business.name,
        category_ids: business.category_ids,
        description: business.description,
        contact_number: business.contact_number || (user?.phone ?? ""),
        whatsapp_number: business.whatsapp_number,
        email: business.email,
        address: business.address,
        city: business.city,
        pincode: business.pincode,
      });
      setBusinessId(business.id);
      setStep(Math.min(Math.max(business.setup_step, 0), STEPS.length - 1));
    } else {
      setForm((f) => ({ ...f, contact_number: f.contact_number || (user?.phone ?? "") }));
    }
    setHydrated(true);
  }, [loading, hydrated, business, user?.phone]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const persist = async (nextStep: number): Promise<string> => {
    const patch: BusinessPatch = { ...form, setup_step: nextStep };
    if (businessId) {
      await updateBusiness(businessId, patch);
      return businessId;
    }
    const b = await createBusinessDraft(patch);
    setBusinessId(b.id);
    return b.id;
  };

  const missingFor = (s: number): string | null => {
    if (s === 0) {
      if (!form.name.trim()) return "Add your business name.";
      if (!form.category_ids.length) return "Choose at least one category.";
    }
    if (s === 1 && !form.contact_number.trim()) return "Add a contact number.";
    if (s === 2) {
      if (!form.address.trim()) return "Add your address.";
      if (!form.city.trim()) return "Add your city.";
      if (!form.pincode.trim()) return "Add your pincode.";
    }
    return null;
  };

  const onContinue = async () => {
    const err = missingFor(step);
    if (err) return Alert.alert("Missing info", err);
    setSaving(true);
    try {
      const next = Math.min(step + 1, STEPS.length - 1);
      await persist(next);
      setStep(next);
    } catch (e) {
      Alert.alert("Couldn’t save", (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const onSaveExit = async () => {
    setSaving(true);
    try {
      await persist(step);
      await switchAppMode("rider");
    } catch (e) {
      Alert.alert("Couldn’t save", (e as Error).message);
      setSaving(false);
    }
  };

  const onCreate = async () => {
    for (let s = 0; s <= 2; s++) {
      const err = missingFor(s);
      if (err) {
        setStep(s);
        return Alert.alert("Missing info", err);
      }
    }
    setSaving(true);
    try {
      const id = businessId ?? (await persist(STEPS.length - 1));
      await updateBusiness(id, {
        ...form,
        status: "active",
        setup_step: STEPS.length - 1,
      });
      router.replace("/(business)/(tabs)/dashboard");
    } catch (e) {
      Alert.alert("Couldn’t create", (e as Error).message);
      setSaving(false);
    }
  };

  const onBack = () => {
    if (step > 0) setStep((s) => s - 1);
    else void switchAppMode("rider");
  };

  if (!hydrated) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={c.brand.primary} />
      </View>
    );
  }

  const isReview = step === STEPS.length - 1;
  const categoryLabel =
    form.category_ids
      .map((id) => tree.find((n) => n.id === id)?.name)
      .filter(Boolean)
      .join(", ") || "—";

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + 4 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack} hitSlop={8}>
          <MaterialIcons name="arrow-back" size={22} color={c.text.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Set up your business</Text>
        <Pressable onPress={onSaveExit} hitSlop={8} disabled={saving}>
          <Text style={styles.saveExit}>Save & exit</Text>
        </Pressable>
      </View>

      {/* progress */}
      <View style={styles.progressRow}>
        {STEPS.map((label, i) => (
          <View
            key={label}
            style={[styles.progressSeg, i <= step && styles.progressSegOn]}
          />
        ))}
      </View>
      <Text style={styles.stepLabel}>
        Step {step + 1} of {STEPS.length} · {STEPS[step]}
      </Text>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 100 }}
        keyboardShouldPersistTaps="handled"
      >
        {step === 0 ? (
          <View style={styles.fields}>
            <Field label="Business name" required>
              <TextField
                value={form.name}
                onChangeText={(v) => set("name", v)}
                placeholder="e.g. Sharma Electricals"
              />
            </Field>
            <Field label="Categories" required hint="Pick all that apply">
              <CategoryChecklist
                tree={tree}
                value={form.category_ids}
                onChange={(v) => set("category_ids", v)}
              />
            </Field>
            <Field label="Description">
              <TextField
                value={form.description}
                onChangeText={(v) => set("description", v)}
                placeholder="A short line about your business"
                multiline
              />
            </Field>
          </View>
        ) : null}

        {step === 1 ? (
          <View style={styles.fields}>
            <Field label="Contact number" required>
              <TextField
                value={form.contact_number}
                onChangeText={(v) => set("contact_number", v)}
                placeholder="10-digit number"
                keyboardType="numeric"
              />
            </Field>
            <Field label="WhatsApp number" hint="Leave blank if same as contact">
              <TextField
                value={form.whatsapp_number}
                onChangeText={(v) => set("whatsapp_number", v)}
                placeholder="10-digit number"
                keyboardType="numeric"
              />
            </Field>
            <Field label="Email">
              <TextField
                value={form.email}
                onChangeText={(v) => set("email", v)}
                placeholder="you@business.com"
                keyboardType="email-address"
              />
            </Field>
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.fields}>
            <Field label="Address" required>
              <TextField
                value={form.address}
                onChangeText={(v) => set("address", v)}
                placeholder="Shop / building, street, area"
                multiline
              />
            </Field>
            <Field label="City" required>
              <TextField
                value={form.city}
                onChangeText={(v) => set("city", v)}
                placeholder="City"
              />
            </Field>
            <Field label="Pincode" required>
              <TextField
                value={form.pincode}
                onChangeText={(v) => set("pincode", v)}
                placeholder="6-digit pincode"
                keyboardType="numeric"
              />
            </Field>
          </View>
        ) : null}

        {isReview ? (
          <View style={styles.reviewCard}>
            <ReviewRow label="Business name" value={form.name} />
            <ReviewRow label="Categories" value={categoryLabel} />
            <ReviewRow label="Description" value={form.description} />
            <ReviewRow label="Contact" value={form.contact_number} />
            <ReviewRow label="WhatsApp" value={form.whatsapp_number} />
            <ReviewRow label="Email" value={form.email} />
            <ReviewRow label="Address" value={form.address} />
            <ReviewRow label="City" value={form.city} />
            <ReviewRow label="Pincode" value={form.pincode} last />
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 10 }]}>
        <Pressable
          style={[styles.primaryBtn, saving && styles.btnDisabled]}
          onPress={isReview ? onCreate : onContinue}
          disabled={saving}
        >
          <Text style={styles.primaryBtnText}>
            {saving ? "Saving…" : isReview ? "Create business" : "Continue"}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function ReviewRow({
  label,
  value,
  last,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.reviewRow, last && styles.reviewRowLast]}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue} numberOfLines={2}>
        {value.trim() || "—"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background.card },
  center: { alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -8,
  },
  headerTitle: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 18,
    color: c.text.primary,
  },
  saveExit: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.brand.primary,
  },
  progressRow: { flexDirection: "row", gap: 6, paddingHorizontal: 20, marginTop: 2 },
  progressSeg: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.background.input,
  },
  progressSegOn: { backgroundColor: c.brand.primary },
  stepLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
    paddingHorizontal: 20,
    marginTop: 8,
  },
  fields: { gap: 18 },

  reviewCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    overflow: "hidden",
  },
  reviewRow: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border.default,
    gap: 2,
  },
  reviewRowLast: { borderBottomWidth: 0 },
  reviewLabel: { fontFamily: FontFamily.medium, fontSize: 12, color: c.text.tertiary },
  reviewValue: { fontFamily: FontFamily.medium, fontSize: 15, color: c.text.primary },

  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.border.default,
    backgroundColor: c.background.card,
  },
  primaryBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.brand.primary,
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { fontFamily: FontFamily.semiBold, fontSize: 16, color: c.text.inverse },
});
