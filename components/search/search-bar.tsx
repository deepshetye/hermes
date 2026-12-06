import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";

export const SEARCH_PLACEHOLDER =
  "Ask AI to find products, services or suppliers…";

/**
 * Shared AI search box, used in two modes so the Home → Search transition reads
 * as the same element:
 *  - "button" (Home): a clickable view that navigates to the Search page.
 *  - "input"  (Search page): an editable, auto-focused text field.
 */
export function SearchBar({
  mode = "button",
  value = "",
  onChangeText,
  onPress,
  autoFocus,
  placeholder = SEARCH_PLACEHOLDER,
}: {
  mode?: "button" | "input";
  value?: string;
  onChangeText?: (text: string) => void;
  onPress?: () => void;
  autoFocus?: boolean;
  placeholder?: string;
}) {
  const icon = (
    <MaterialIcons
      name="auto-awesome"
      size={20}
      color="#6D5BD0"
      style={styles.icon}
    />
  );

  if (mode === "input") {
    return (
      <View style={styles.wrap}>
        {icon}
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={C.textSubtle}
          autoFocus={autoFocus}
          multiline
          textAlignVertical="top"
          returnKeyType="search"
        />
      </View>
    );
  }

  return (
    <Pressable
      style={styles.wrap}
      onPress={onPress}
      accessibilityRole="search"
      accessibilityLabel={placeholder}
    >
      {icon}
      <Text style={[styles.input, !value && styles.placeholder]} numberOfLines={2}>
        {value || placeholder}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    minHeight: 54,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  icon: { marginTop: 1 },
  input: {
    flex: 1,
    padding: 0,
    fontFamily: FontFamily.regular,
    fontSize: 15,
    lineHeight: 20,
    color: C.textMain,
  },
  placeholder: { color: C.textSubtle },
});
