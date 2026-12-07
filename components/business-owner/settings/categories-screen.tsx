import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, StyleSheet, Text } from "react-native";

import { CategoryChecklist } from "@/components/business-owner/settings/category-checklist";
import {
  SettingsScaffold,
  useBusinessForm,
} from "@/components/business-owner/settings/settings-scaffold";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { fetchCategoryTree, type Business, type CategoryNode } from "@/lib/business";

type F = { category_ids: string[] };

function toForm(b: Business): F {
  return { category_ids: b.category_ids };
}

export function BusinessCategoriesScreen() {
  const { ready, form, set, save } = useBusinessForm(toForm);
  const [saving, setSaving] = useState(false);
  const [tree, setTree] = useState<CategoryNode[]>([]);
  const [loadingTree, setLoadingTree] = useState(true);

  useEffect(() => {
    void fetchCategoryTree()
      .then(setTree)
      .catch(() => {})
      .finally(() => setLoadingTree(false));
  }, []);

  const onSave = async () => {
    setSaving(true);
    try {
      await save({ category_ids: form?.category_ids ?? [] });
      router.back();
    } catch (e) {
      Alert.alert("Couldn’t save", (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsScaffold
      title="Categories"
      ready={ready && !loadingTree}
      saving={saving}
      onSave={onSave}
    >
      <Text style={styles.help}>Choose the categories your business belongs to.</Text>
      <CategoryChecklist
        tree={tree}
        value={form?.category_ids ?? []}
        onChange={(v) => set("category_ids", v)}
      />
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  help: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    color: c.text.secondary,
    marginBottom: 12,
  },
});
