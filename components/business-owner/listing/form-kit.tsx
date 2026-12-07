import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as ImagePicker from "expo-image-picker";
import { type ComponentRef, type ReactNode, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import { ensureMediaLibraryPermission } from "@/lib/ensure-media-permission";

export type Option = { value: string; label: string };

// ---- layout -----------------------------------------------------------------

export function SectionCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.req}> *</Text> : null}
      </Text>
      {children}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

// ---- text -------------------------------------------------------------------

export function TextField({
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  multiline,
  prefix,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "numeric" | "email-address";
  multiline?: boolean;
  prefix?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        styles.inputWrap,
        multiline && styles.inputWrapMultiline,
        focused && styles.inputWrapFocused,
      ]}
    >
      {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.text.placeholder}
        keyboardType={keyboardType}
        multiline={multiline}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, multiline && styles.inputMultiline]}
      />
    </View>
  );
}

// ---- segment (inline, for small enums) --------------------------------------

export function SegmentField({
  value,
  options,
  onChange,
}: {
  value: string;
  options: Option[];
  onChange: (v: string) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[styles.segmentBtn, active && styles.segmentBtnOn]}
          >
            <Text style={[styles.segmentText, active && styles.segmentTextOn]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---- select (opens a searchable bottom sheet) -------------------------------

export function SelectField({
  value,
  options,
  onChange,
  placeholder = "Choose…",
  searchable,
  sheetTitle,
}: {
  value: string | null;
  options: Option[];
  onChange: (v: string) => void;
  placeholder?: string;
  searchable?: boolean;
  sheetTitle?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <>
      <Pressable style={styles.select} onPress={() => setOpen(true)}>
        <Text
          style={[styles.selectText, !selected && styles.selectPlaceholder]}
          numberOfLines={1}
        >
          {selected ? selected.label : placeholder}
        </Text>
        <MaterialIcons name="expand-more" size={20} color={c.text.tertiary} />
      </Pressable>
      <PickerSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={sheetTitle ?? placeholder}
        options={options}
        value={value}
        searchable={searchable}
        onSelect={(v) => {
          onChange(v);
          setOpen(false);
        }}
      />
    </>
  );
}

function PickerSheet({
  visible,
  onClose,
  title,
  options,
  value,
  onSelect,
  searchable,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  options: Option[];
  value: string | null;
  onSelect: (v: string) => void;
  searchable?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onShow={() => {
        setQuery("");
        if (searchable) setTimeout(() => searchRef.current?.focus(), 80);
      }}
    >
      <KeyboardAvoidingView
        style={styles.sheetOverlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 8 }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <MaterialIcons name="close" size={22} color={c.text.secondary} />
            </Pressable>
          </View>
          {searchable ? (
            <View style={styles.searchWrap}>
              <MaterialIcons name="search" size={18} color={c.text.tertiary} />
              <TextInput
                ref={searchRef}
                value={query}
                onChangeText={setQuery}
                placeholder="Search…"
                placeholderTextColor={c.text.placeholder}
                style={styles.searchInput}
              />
            </View>
          ) : null}
          <FlatList
            data={filtered}
            keyExtractor={(o) => o.value}
            keyboardShouldPersistTaps="handled"
            style={styles.sheetList}
            renderItem={({ item }) => {
              const active = item.value === value;
              return (
                <Pressable style={styles.optionRow} onPress={() => onSelect(item.value)}>
                  <Text style={[styles.optionText, active && styles.optionTextOn]}>
                    {item.label}
                  </Text>
                  {active ? (
                    <MaterialIcons name="check" size={20} color={c.brand.primary} />
                  ) : null}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text style={styles.noResults}>
                {options.length === 0 ? "Nothing here yet" : "No matches"}
              </Text>
            }
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---- tree select (nested categories) ---------------------------------------

export type TreeNode = { id: string; name: string; parentId: string | null };

export function TreeSelectField({
  nodes,
  value,
  onChange,
  placeholder = "Choose…",
  sheetTitle,
}: {
  nodes: TreeNode[];
  value: string | null;
  onChange: (id: string) => void;
  placeholder?: string;
  sheetTitle?: string;
}) {
  const [open, setOpen] = useState(false);
  const selectedName = value
    ? nodes.find((n) => n.id === value)?.name ?? ""
    : "";
  return (
    <>
      <Pressable style={styles.select} onPress={() => setOpen(true)}>
        <Text
          style={[styles.selectText, !selectedName && styles.selectPlaceholder]}
          numberOfLines={1}
        >
          {selectedName || placeholder}
        </Text>
        <MaterialIcons name="expand-more" size={20} color={c.text.tertiary} />
      </Pressable>
      <TreeSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={sheetTitle ?? placeholder}
        nodes={nodes}
        value={value}
        onSelect={(id) => {
          onChange(id);
          setOpen(false);
        }}
      />
    </>
  );
}

function TreeSheet({
  visible,
  onClose,
  title,
  nodes,
  value,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  nodes: TreeNode[];
  value: string | null;
  onSelect: (id: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [stack, setStack] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null);

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const childrenOf = useMemo(() => {
    const m = new Map<string | null, TreeNode[]>();
    for (const n of nodes) {
      const arr = m.get(n.parentId) ?? [];
      arr.push(n);
      m.set(n.parentId, arr);
    }
    for (const arr of m.values()) arr.sort((a, b) => a.name.localeCompare(b.name));
    return m;
  }, [nodes]);

  const hasChildren = (id: string) => (childrenOf.get(id)?.length ?? 0) > 0;
  const currentParentId = stack.length ? stack[stack.length - 1] : null;
  const parentNode = currentParentId ? byId.get(currentParentId) : undefined;
  const level = childrenOf.get(currentParentId) ?? [];

  const q = query.trim().toLowerCase();
  const searchHits = q
    ? nodes.filter((n) => n.name.toLowerCase().includes(q))
    : null;

  const pathOf = (id: string) => {
    const parts: string[] = [];
    let cur: TreeNode | undefined = byId.get(id);
    while (cur) {
      parts.unshift(cur.name);
      cur = cur.parentId ? byId.get(cur.parentId) : undefined;
    }
    return parts.join(" › ");
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onShow={() => {
        setStack([]);
        setQuery("");
        setTimeout(() => searchRef.current?.focus(), 80);
      }}
    >
      <KeyboardAvoidingView
        style={styles.sheetOverlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 8 }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <MaterialIcons name="close" size={22} color={c.text.secondary} />
            </Pressable>
          </View>

          <View style={styles.searchWrap}>
            <MaterialIcons name="search" size={18} color={c.text.tertiary} />
            <TextInput
              ref={searchRef}
              value={query}
              onChangeText={setQuery}
              placeholder="Search categories…"
              placeholderTextColor={c.text.placeholder}
              style={styles.searchInput}
            />
          </View>

          {searchHits ? (
            <FlatList
              data={searchHits}
              keyExtractor={(n) => n.id}
              keyboardShouldPersistTaps="handled"
              style={styles.sheetList}
              renderItem={({ item }) => (
                <Pressable style={styles.optionRow} onPress={() => onSelect(item.id)}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={[styles.optionText, item.id === value && styles.optionTextOn]}
                    >
                      {item.name}
                    </Text>
                    {item.parentId ? (
                      <Text style={styles.treePath} numberOfLines={1}>
                        {pathOf(item.id)}
                      </Text>
                    ) : null}
                  </View>
                  {item.id === value ? (
                    <MaterialIcons name="check" size={20} color={c.brand.primary} />
                  ) : null}
                </Pressable>
              )}
              ListEmptyComponent={<Text style={styles.noResults}>No matches</Text>}
            />
          ) : (
            <>
              {parentNode ? (
                <View style={styles.treeNav}>
                  <Pressable
                    style={styles.treeBack}
                    onPress={() => setStack((s) => s.slice(0, -1))}
                  >
                    <MaterialIcons
                      name="chevron-left"
                      size={20}
                      color={c.text.secondary}
                    />
                    <Text style={styles.treeBackText} numberOfLines={1}>
                      {parentNode.name}
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.treeUse}
                    onPress={() => onSelect(parentNode.id)}
                  >
                    <Text style={styles.treeUseText}>Use this</Text>
                  </Pressable>
                </View>
              ) : null}
              <FlatList
                data={level}
                keyExtractor={(n) => n.id}
                keyboardShouldPersistTaps="handled"
                style={styles.sheetList}
                renderItem={({ item }) => {
                  const kids = hasChildren(item.id);
                  const active = item.id === value;
                  return (
                    <Pressable
                      style={styles.optionRow}
                      onPress={() =>
                        kids ? setStack((s) => [...s, item.id]) : onSelect(item.id)
                      }
                    >
                      <Text
                        style={[styles.optionText, active && styles.optionTextOn]}
                        numberOfLines={1}
                      >
                        {item.name}
                      </Text>
                      {kids ? (
                        <MaterialIcons
                          name="chevron-right"
                          size={20}
                          color={c.text.tertiary}
                        />
                      ) : active ? (
                        <MaterialIcons name="check" size={20} color={c.brand.primary} />
                      ) : null}
                    </Pressable>
                  );
                }}
                ListEmptyComponent={
                  <Text style={styles.noResults}>Nothing here yet</Text>
                }
              />
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---- toggle -----------------------------------------------------------------

export function ToggleField({
  label,
  subtitle,
  value,
  onValueChange,
}: {
  label: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <Pressable style={styles.toggleRow} onPress={() => onValueChange(!value)}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {subtitle ? <Text style={styles.toggleSub}>{subtitle}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: c.ui.switchTrackOff, true: c.brand.primary }}
        thumbColor={c.ui.switchThumb}
      />
    </Pressable>
  );
}

// ---- keywords ---------------------------------------------------------------

export function KeywordsField({
  values,
  onChange,
  max = 5,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  max?: number;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (!v || values.includes(v) || values.length >= max) return;
    onChange([...values, v]);
    setDraft("");
  };
  return (
    <View style={{ gap: 10 }}>
      {values.length ? (
        <View style={styles.chips}>
          {values.map((k) => (
            <View key={k} style={styles.chip}>
              <Text style={styles.chipText}>{k}</Text>
              <Pressable
                onPress={() => onChange(values.filter((x) => x !== k))}
                hitSlop={6}
              >
                <MaterialIcons name="close" size={14} color={c.text.secondary} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      {values.length < max ? (
        <View style={styles.keywordInputRow}>
          <View style={[styles.inputWrap, { flex: 1 }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={`Add keyword (${values.length}/${max})`}
              placeholderTextColor={c.text.placeholder}
              style={styles.input}
              onSubmitEditing={add}
              returnKeyType="done"
            />
          </View>
          <Pressable style={styles.addBtn} onPress={add}>
            <MaterialIcons name="add" size={20} color={c.text.inverse} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

// ---- photos -----------------------------------------------------------------

export function PhotoField({
  values,
  onChange,
  max = 5,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  max?: number;
}) {
  const pick = async () => {
    if (values.length >= max) return;
    const ok = await ensureMediaLibraryPermission();
    if (!ok) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: max - values.length,
      quality: 0.85,
    });
    if (result.canceled) return;
    const uris = result.assets.map((a) => a.uri);
    onChange([...values, ...uris].slice(0, max));
  };

  return (
    <View style={styles.photoGrid}>
      {values.map((uri, i) => (
        <View key={`${uri}-${i}`} style={styles.photoSlot}>
          <Image source={{ uri }} style={styles.photo} />
          <Pressable
            style={styles.photoRemove}
            onPress={() => onChange(values.filter((_, idx) => idx !== i))}
            hitSlop={6}
          >
            <MaterialIcons name="close" size={14} color={c.text.inverse} />
          </Pressable>
        </View>
      ))}
      {values.length < max ? (
        <Pressable style={styles.photoAdd} onPress={pick}>
          <MaterialIcons name="add-a-photo" size={22} color={c.text.tertiary} />
          <Text style={styles.photoAddText}>Add</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 18 },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: c.text.primary,
    marginBottom: 10,
  },
  sectionBody: {
    backgroundColor: c.background.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border.default,
    padding: 14,
    gap: 16,
  },

  field: { gap: 8 },
  label: { fontFamily: FontFamily.medium, fontSize: 14, color: c.text.primary },
  req: { color: c.status.errorText },
  hint: { fontFamily: FontFamily.regular, fontSize: 12, color: c.text.tertiary },

  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.card,
    paddingHorizontal: 12,
  },
  inputWrapMultiline: { minHeight: 96, alignItems: "flex-start" },
  inputWrapFocused: { borderColor: c.border.focus },
  prefix: {
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: c.text.secondary,
    marginRight: 4,
  },
  input: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: c.text.primary,
    paddingVertical: 10,
  },
  inputMultiline: { textAlignVertical: "top", minHeight: 80 },

  segment: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  segmentBtn: {
    paddingHorizontal: 16,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border.default,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentBtnOn: { backgroundColor: c.brand.accentLight, borderColor: c.brand.primary },
  segmentText: { fontFamily: FontFamily.medium, fontSize: 14, color: c.text.secondary },
  segmentTextOn: { color: c.brand.primary, fontFamily: FontFamily.semiBold },

  select: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border.default,
    paddingHorizontal: 12,
  },
  selectText: { flex: 1, fontFamily: FontFamily.medium, fontSize: 15, color: c.text.primary },
  selectPlaceholder: { color: c.text.placeholder },

  sheetOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: c.background.overlay,
  },
  sheet: {
    maxHeight: "80%",
    backgroundColor: c.background.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.border.strong,
    marginBottom: 8,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 10,
  },
  sheetTitle: { fontFamily: FontFamily.semiBold, fontSize: 17, color: c.text.primary },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    borderRadius: 12,
    backgroundColor: c.background.input,
    paddingHorizontal: 12,
    marginBottom: 6,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: c.text.primary,
  },
  sheetList: { flexGrow: 0, flexShrink: 1 },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border.default,
  },
  optionText: { fontFamily: FontFamily.medium, fontSize: 15, color: c.text.primary },
  optionTextOn: { color: c.brand.primary, fontFamily: FontFamily.semiBold },
  noResults: {
    textAlign: "center",
    paddingVertical: 24,
    fontFamily: FontFamily.medium,
    color: c.text.tertiary,
  },
  treePath: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    color: c.text.tertiary,
    marginTop: 2,
  },
  treeNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border.default,
  },
  treeBack: { flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0 },
  treeBackText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    color: c.text.secondary,
  },
  treeUse: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: c.brand.accentLight,
  },
  treeUseText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: c.brand.primary,
  },

  toggleRow: { flexDirection: "row", alignItems: "center" },
  toggleLabel: { fontFamily: FontFamily.medium, fontSize: 15, color: c.text.primary },
  toggleSub: {
    marginTop: 2,
    fontFamily: FontFamily.regular,
    fontSize: 13,
    color: c.text.secondary,
  },

  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 12,
    paddingRight: 8,
    height: 32,
    borderRadius: 999,
    backgroundColor: c.background.input,
  },
  chipText: { fontFamily: FontFamily.medium, fontSize: 13, color: c.text.primary },
  keywordInputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  addBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.brand.primary,
  },

  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  photoSlot: { width: 76, height: 76, borderRadius: 12, overflow: "hidden" },
  photo: { width: "100%", height: "100%" },
  photoRemove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  photoAdd: {
    width: 76,
    height: 76,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.border.strong,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  photoAddText: { fontFamily: FontFamily.medium, fontSize: 12, color: c.text.tertiary },
});
