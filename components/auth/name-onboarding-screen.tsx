import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FontFamily } from "@/constants/fonts";
import { lightColors as c, lightTheme } from "@/constants/theme";
import { useSession } from "@/contexts/session-context";

const C = {
  bg: c.background.card,
  textMain: c.text.primary,
  textSecondary: c.text.secondary,
  textSubtle: c.text.tertiary,
  uiSubtle: c.background.input,
  buttonSurface: c.brand.primary,
  buttonText: c.text.onPrimary,
  radiusInput: 12,
  radiusPill: 24,
};

export function NameOnboardingScreen() {
  const router = useRouter();
  const { completeProfile } = useSession();
  const insets = useSafeAreaInsets();
  const { phone: phoneParam } = useLocalSearchParams<{
    phone?: string | string[];
  }>();
  const phoneDigits = useMemo(() => {
    const raw = Array.isArray(phoneParam) ? phoneParam[0] : phoneParam;
    return typeof raw === "string" ? raw.replace(/\D/g, "") : "";
  }, [phoneParam]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [saving, setSaving] = useState(false);
  const firstNameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const lastNameRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (phoneDigits.length !== 10) {
      router.replace("/(auth)/sign-in");
    }
  }, [phoneDigits, router]);

  const onBack = useCallback(() => {
    router.back();
  }, [router]);

  const onNext = useCallback(async () => {
    const f = firstName.trim();
    const l = lastName.trim();
    if (!f || !l) return;
    try {
      setSaving(true);
      await completeProfile({ firstName: f, lastName: l });
      router.replace("/(app)/(tabs)/home");
    } catch (error) {
      Alert.alert(
        "Unable to save profile",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }, [completeProfile, firstName, lastName, router]);

  const canNext =
    firstName.trim().length > 0 && lastName.trim().length > 0 && !saving;

  useFocusEffect(
    useCallback(() => {
      const raf = requestAnimationFrame(() => {
        firstNameRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }, []),
  );

  if (phoneDigits.length !== 10) {
    return null;
  }

  return (
    <View
      style={[styles.root, { backgroundColor: C.bg, paddingTop: insets.top }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={onBack}
            hitSlop={12}
            style={({ pressed }) => [
              styles.backChip,
              pressed && styles.backChipPressed,
            ]}
          >
            <MaterialIcons name="arrow-back" size={20} color={C.textMain} />
          </Pressable>
        </View>

        <Text style={styles.title}>What would we call you?</Text>
        <Text style={styles.subtitle}>
          We'll use this to personalize your experience.
        </Text>

        <TextInput
          ref={firstNameRef}
          value={firstName}
          onChangeText={setFirstName}
          placeholder="First name"
          placeholderTextColor={C.textSubtle}
          autoCapitalize="words"
          autoComplete="given-name"
          textContentType="givenName"
          importantForAutofill="yes"
          autoFocus
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => lastNameRef.current?.focus()}
          style={styles.input}
          selectionColor={C.textMain}
        />
        <TextInput
          ref={lastNameRef}
          value={lastName}
          onChangeText={setLastName}
          placeholder="Last name"
          placeholderTextColor={C.textSubtle}
          autoCapitalize="words"
          autoComplete="family-name"
          textContentType="familyName"
          importantForAutofill="yes"
          returnKeyType="done"
          onSubmitEditing={() => {
            if (canNext) void onNext();
          }}
          style={[styles.input, styles.inputSecond]}
          selectionColor={C.textMain}
        />

        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}
        >
          <Pressable
            onPress={onNext}
            disabled={!canNext}
            style={({ pressed }) => [
              styles.cta,
              !canNext && styles.ctaDisabled,
              pressed && canNext && styles.ctaPressed,
            ]}
          >
            <Text style={styles.ctaLabel}>
              {saving ? "Setting you up..." : "Get started"}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1, paddingHorizontal: 20 },
  headerRow: { marginTop: 8, marginBottom: 10 },
  backChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.uiSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  backChipPressed: { opacity: 0.92 },
  title: {
    ...lightTheme.typography.styles.brandTitle,
    marginBottom: 8,
    marginTop: 16,
  },
  subtitle: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: C.textSecondary,
    marginBottom: 28,
  },
  input: {
    width: "100%",
    maxWidth: 350,
    alignSelf: "center",
    height: 48,
    borderRadius: C.radiusInput,
    backgroundColor: C.uiSubtle,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 18,
    color: C.textMain,
  },
  inputSecond: {
    marginTop: 12,
  },
  spacer: { flex: 1, minHeight: 24 },
  footer: { width: "100%", alignItems: "center", marginTop: 28 },
  cta: {
    width: "100%",
    maxWidth: 350,
    height: 48,
    borderRadius: C.radiusPill,
    backgroundColor: C.buttonSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaPressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  ctaDisabled: { opacity: 0.45 },
  ctaLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 24,
    color: C.buttonText,
  },
});
