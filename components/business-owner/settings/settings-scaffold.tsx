import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import {
  updateBusiness,
  useMyBusiness,
  type Business,
  type BusinessPatch,
} from "@/lib/business";

/**
 * Loads the user's business, hydrates a local form once, and persists a patch.
 * Each settings screen supplies how to turn the business into its form.
 */
export function useBusinessForm<F extends object>(toForm: (b: Business) => F) {
  const { business, loading, refetch } = useMyBusiness();
  const [form, setFormState] = useState<F | null>(null);

  useEffect(() => {
    if (!loading && business && form === null) setFormState(toForm(business));
  }, [loading, business, form, toForm]);

  const set = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setFormState((f) => (f ? ({ ...f, [key]: value } as F) : f));
  }, []);

  const save = useCallback(
    async (patch: BusinessPatch) => {
      if (!business) return;
      await updateBusiness(business.id, patch);
      await refetch();
    },
    [business, refetch],
  );

  return { business, ready: !loading && form !== null, form: form as F, set, save };
}

export function SettingsScaffold({
  title,
  ready,
  saving,
  onSave,
  children,
}: {
  title: string;
  ready: boolean;
  saving: boolean;
  onSave: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + 4 }]}>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={8}>
          <MaterialIcons name="arrow-back" size={22} color={c.text.primary} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>

      {!ready ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.brand.primary} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 100 }}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      )}

      <View style={[styles.footer, { paddingBottom: insets.bottom + 10 }]}>
        <Pressable
          style={[styles.saveBtn, (saving || !ready) && styles.disabled]}
          onPress={onSave}
          disabled={saving || !ready}
        >
          <Text style={styles.saveBtnText}>
            {saving ? "Saving…" : "Save changes"}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background.card },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border.default,
  },
  back: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -8,
  },
  title: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 18,
    color: c.text.primary,
  },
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
  disabled: { opacity: 0.6 },
  saveBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: c.text.inverse,
  },
});
