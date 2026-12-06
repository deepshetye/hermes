import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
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

import {
  Field,
  PhotoField,
  SectionCard,
  SegmentField,
  SelectField,
  TextField,
  ToggleField,
  KeywordsField,
} from "@/components/business-owner/listing/form-kit";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import {
  createListing,
  deleteListing,
  DISCOUNT_UNITS,
  GST_SLABS,
  MOCK_CATEGORIES,
  PRICING_TYPES,
  TIME_UNITS,
  UNIT_TYPES,
  updateListing,
  useListings,
  type DiscountUnit,
  type GstSlab,
  type Listing,
  type ListingInput,
  type ListingType,
  type PricingType,
  type TimeUnit,
} from "@/lib/listings";

type FormState = {
  type: ListingType;
  name: string;
  categoryId: string | null;
  description: string;
  keywords: string[];
  photos: string[];
  price: string;
  pricingType: PricingType;
  gstSlab: GstSlab;
  taxCode: string;
  discount: string;
  discountUnit: DiscountUnit;
  unitType: string;
  inStock: boolean;
  estimateTime: string;
  estimateUnit: TimeUnit;
  visible: boolean;
};

function initialForm(type: ListingType): FormState {
  return {
    type,
    name: "",
    categoryId: null,
    description: "",
    keywords: [],
    photos: [],
    price: "",
    pricingType: "fixed",
    gstSlab: "G0",
    taxCode: "",
    discount: "",
    discountUnit: "rupee",
    unitType: "PCS",
    inStock: true,
    estimateTime: "",
    estimateUnit: "days",
    visible: true,
  };
}

function fromListing(l: Listing): FormState {
  return {
    type: l.type,
    name: l.name,
    categoryId: l.categoryId,
    description: l.description,
    keywords: l.keywords,
    photos: l.photos,
    price: l.price ? String(l.price) : "",
    pricingType: l.pricingType,
    gstSlab: l.gstSlab,
    taxCode: l.taxCode,
    discount: l.discount != null ? String(l.discount) : "",
    discountUnit: l.discountUnit ?? "rupee",
    unitType: l.unitType ?? "PCS",
    inStock: l.inStock ?? true,
    estimateTime: l.estimateTime != null ? String(l.estimateTime) : "",
    estimateUnit: l.estimateUnit ?? "days",
    visible: l.visible,
  };
}

export function ListingEditorScreen() {
  const insets = useSafeAreaInsets();
  const { listingId } = useLocalSearchParams<{ listingId: string }>();
  const { listings } = useListings();

  const isNew = listingId === "new";
  const existing = isNew ? undefined : listings.find((l) => l.id === listingId);

  const [form, setForm] = useState<FormState>(() =>
    existing ? fromListing(existing) : initialForm("product"),
  );
  const [saving, setSaving] = useState(false);

  const isProduct = form.type === "product";
  const noun = isProduct ? "product" : "service";

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const validate = (): string | null => {
    if (!form.name.trim()) return "Add a name.";
    if (!form.categoryId) return "Choose a category.";
    const p = parseFloat(form.price);
    if (!form.price.trim() || Number.isNaN(p) || p < 0)
      return "Add a valid price.";
    return null;
  };

  const save = async () => {
    const err = validate();
    if (err) {
      Alert.alert("Missing info", err);
      return;
    }
    setSaving(true);
    try {
      const input: ListingInput = {
        type: form.type,
        name: form.name.trim(),
        categoryId: form.categoryId,
        description: form.description.trim(),
        keywords: form.keywords,
        photos: form.photos,
        price: parseFloat(form.price) || 0,
        pricingType: form.pricingType,
        gstSlab: form.gstSlab,
        taxCode: form.taxCode.trim().toUpperCase(),
        visible: form.visible,
        ...(isProduct
          ? {
              discount: form.discount ? parseFloat(form.discount) : undefined,
              discountUnit: form.discountUnit,
              unitType: form.unitType,
              inStock: form.inStock,
            }
          : {
              estimateTime: form.estimateTime
                ? parseFloat(form.estimateTime)
                : undefined,
              estimateUnit: form.estimateUnit,
            }),
      };
      if (existing) await updateListing(existing.id, input);
      else await createListing(input);
      router.back();
    } catch (e) {
      Alert.alert("Could not save", (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert("Delete listing", `Delete “${existing.name}”? This can’t be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteListing(existing.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + 4 }]}>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={8}>
          <MaterialIcons name="arrow-back" size={22} color={c.text.primary} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {existing ? "Edit listing" : "New listing"}
        </Text>
        {existing ? (
          <Pressable style={styles.headerIcon} onPress={remove} hitSlop={8}>
            <MaterialIcons name="delete-outline" size={22} color={c.status.errorText} />
          </Pressable>
        ) : (
          <View style={styles.headerIcon} />
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 100 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Type */}
        <SectionCard title="Type">
          {existing ? (
            <View style={styles.lockedType}>
              <MaterialIcons
                name={isProduct ? "inventory-2" : "home-repair-service"}
                size={18}
                color={c.text.secondary}
              />
              <Text style={styles.lockedTypeText}>
                {isProduct ? "Product" : "Service"}
              </Text>
            </View>
          ) : (
            <SegmentField
              value={form.type}
              options={[
                { value: "product", label: "Product" },
                { value: "service", label: "Service" },
              ]}
              onChange={(v) => set("type", v as ListingType)}
            />
          )}
        </SectionCard>

        {/* Basics */}
        <SectionCard title="Basics">
          <Field label="Name" required>
            <TextField
              value={form.name}
              onChangeText={(v) => set("name", v)}
              placeholder={isProduct ? "e.g. Steel water bottle" : "e.g. AC repair"}
            />
          </Field>
          <Field label="Category" required>
            <SelectField
              value={form.categoryId}
              options={MOCK_CATEGORIES}
              onChange={(v) => set("categoryId", v)}
              placeholder="Choose a category"
              sheetTitle="Category"
              searchable
            />
          </Field>
          <Field label="Description">
            <TextField
              value={form.description}
              onChangeText={(v) => set("description", v)}
              placeholder="Describe what you offer"
              multiline
            />
          </Field>
          <Field label="Keywords" hint="Up to 5 — helps buyers find you">
            <KeywordsField
              values={form.keywords}
              onChange={(v) => set("keywords", v)}
            />
          </Field>
        </SectionCard>

        {/* Pricing */}
        <SectionCard title="Pricing">
          <Field label="Price (excl. GST)" required>
            <TextField
              value={form.price}
              onChangeText={(v) => set("price", v)}
              placeholder="0"
              keyboardType="numeric"
              prefix="₹"
            />
          </Field>
          <Field label="Pricing type">
            <SegmentField
              value={form.pricingType}
              options={PRICING_TYPES}
              onChange={(v) => set("pricingType", v as PricingType)}
            />
          </Field>
          <Field label="GST slab">
            <SelectField
              value={form.gstSlab}
              options={GST_SLABS}
              onChange={(v) => set("gstSlab", v as GstSlab)}
              sheetTitle="GST slab"
            />
          </Field>
          <Field label={isProduct ? "HSN code" : "SAC code"}>
            <TextField
              value={form.taxCode}
              onChangeText={(v) => set("taxCode", v)}
              placeholder={isProduct ? "HSN" : "SAC"}
            />
          </Field>

          {isProduct ? (
            <>
              <Field label="Discount">
                <View style={styles.inlineRow}>
                  <View style={{ flex: 1 }}>
                    <TextField
                      value={form.discount}
                      onChangeText={(v) => set("discount", v)}
                      placeholder="0"
                      keyboardType="numeric"
                    />
                  </View>
                  <SegmentField
                    value={form.discountUnit}
                    options={DISCOUNT_UNITS}
                    onChange={(v) => set("discountUnit", v as DiscountUnit)}
                  />
                </View>
              </Field>
              <Field label="Unit">
                <SelectField
                  value={form.unitType}
                  options={UNIT_TYPES}
                  onChange={(v) => set("unitType", v)}
                  sheetTitle="Unit"
                  searchable
                />
              </Field>
            </>
          ) : (
            <Field label="Estimated time">
              <View style={styles.inlineRow}>
                <View style={{ flex: 1 }}>
                  <TextField
                    value={form.estimateTime}
                    onChangeText={(v) => set("estimateTime", v)}
                    placeholder="0"
                    keyboardType="numeric"
                  />
                </View>
                <SegmentField
                  value={form.estimateUnit}
                  options={TIME_UNITS}
                  onChange={(v) => set("estimateUnit", v as TimeUnit)}
                />
              </View>
            </Field>
          )}
        </SectionCard>

        {/* Photos */}
        <SectionCard title="Photos">
          <PhotoField
            values={form.photos}
            onChange={(v) => set("photos", v)}
            max={isProduct ? 5 : 4}
          />
        </SectionCard>

        {/* Availability */}
        <SectionCard title="Availability">
          <ToggleField
            label="Visible"
            subtitle="Show this listing to customers"
            value={form.visible}
            onValueChange={(v) => set("visible", v)}
          />
          {isProduct ? (
            <ToggleField
              label="In stock"
              subtitle="Available to order right now"
              value={form.inStock}
              onValueChange={(v) => set("inStock", v)}
            />
          ) : null}
        </SectionCard>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 10 }]}>
        <Pressable
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={save}
          disabled={saving}
        >
          <Text style={styles.saveBtnText}>
            {saving ? "Saving…" : existing ? "Save changes" : `Add ${noun}`}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background.card },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border.default,
  },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center", marginLeft: -8 },
  headerTitle: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 18,
    color: c.text.primary,
  },
  headerIcon: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },

  lockedType: { flexDirection: "row", alignItems: "center", gap: 8 },
  lockedTypeText: { fontFamily: FontFamily.semiBold, fontSize: 15, color: c.text.primary },

  inlineRow: { flexDirection: "row", alignItems: "center", gap: 10 },

  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.border.default,
    backgroundColor: c.background.card,
  },
  saveBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.brand.primary,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { fontFamily: FontFamily.semiBold, fontSize: 16, color: c.text.inverse },
});
