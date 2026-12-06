import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState, type ComponentRef } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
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
  uiBorder: c.border.strong,
  buttonSurface: c.brand.primary,
  buttonText: c.text.onPrimary,
  radiusInput: 12,
  radiusPill: 24,
};

const PHONE_DIGIT_LEN = 10;

function normalizeIndianPhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length > PHONE_DIGIT_LEN && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  return digits.slice(0, PHONE_DIGIT_LEN);
}

export function ContactDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const phoneInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const { requestOtp } = useSession();
  const [phone, setPhone] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [sending, setSending] = useState(false);

  const digits = phone.replace(/\D/g, "").slice(0, PHONE_DIGIT_LEN);

  const onSendCode = useCallback(async () => {
    if (digits.length !== PHONE_DIGIT_LEN) {
      Alert.alert(
        "Phone number",
        `Enter a ${PHONE_DIGIT_LEN}-digit phone number.`,
      );
      return;
    }
    try {
      setSending(true);
      const result = await requestOtp(digits);
      if (__DEV__ && result.devOtp) {
        Alert.alert("Dev OTP", `Use ${result.devOtp} to continue`);
      }
      router.push({ pathname: "/(auth)/otp", params: { phone: digits } });
    } catch (error) {
      Alert.alert(
        "Unable to send OTP",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSending(false);
    }
  }, [digits, requestOtp, router]);

  const canSubmit =
    digits.length === PHONE_DIGIT_LEN && acceptedTerms && !sending;

  const openLink = useCallback((url: string) => {
    Linking.openURL(url).catch(() => {
      Alert.alert("Unable to open link", "Please try again later.");
    });
  }, []);

  const onPhoneChange = useCallback((t: string) => {
    setPhone(normalizeIndianPhone(t));
  }, []);

  useFocusEffect(
    useCallback(() => {
      const raf = requestAnimationFrame(() => {
        phoneInputRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }, []),
  );

  return (
    <View
      style={[styles.root, { backgroundColor: C.bg, paddingTop: insets.top }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <Text style={styles.title}>What's your phone number?</Text>
        <Text style={styles.subtitle}>
          We'll use this to verify your account and send you a verification
          code.
        </Text>

        <Pressable
          style={styles.inputRow}
          onPress={() => phoneInputRef.current?.focus()}
        >
          <Text style={styles.countryEmoji}>🇮🇳</Text>
          <TextInput
            ref={phoneInputRef}
            value={phone}
            onChangeText={onPhoneChange}
            placeholder="Phone number"
            placeholderTextColor={C.textSubtle}
            keyboardType="phone-pad"
            inputMode="tel"
            autoFocus
            autoComplete={Platform.OS === "android" ? "tel-national" : "tel"}
            textContentType="telephoneNumber"
            importantForAutofill="yes"
            autoCorrect={false}
            spellCheck={false}
            returnKeyType="done"
            style={styles.phoneInput}
            selectionColor={C.textMain}
          />
        </Pressable>

        <View style={styles.tncRow}>
          <Pressable
            onPress={() => setAcceptedTerms((v) => !v)}
            hitSlop={8}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: acceptedTerms }}
          >
            <MaterialIcons
              name={acceptedTerms ? "check-box" : "check-box-outline-blank"}
              size={22}
              color={acceptedTerms ? C.buttonSurface : C.uiBorder}
            />
          </Pressable>
          <Text style={styles.tncText}>
            I agree to the{" "}
            <Text
              style={styles.tncLink}
              onPress={() => openLink("https://produx.app/terms")}
            >
              Terms & Conditions
            </Text>{" "}
            and{" "}
            <Text
              style={styles.tncLink}
              onPress={() => openLink("https://produx.app/privacy")}
            >
              Privacy Policy
            </Text>
            .
          </Text>
        </View>

        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}
        >
          <Pressable
            onPress={onSendCode}
            disabled={!canSubmit}
            style={({ pressed }) => [
              styles.cta,
              !canSubmit && styles.ctaDisabled,
              pressed && canSubmit && styles.ctaPressed,
            ]}
          >
            <Text style={styles.ctaLabel}>
              {sending ? "Sending..." : "Send verification code"}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
    paddingHorizontal: 20,
  },
  headerRow: {
    marginTop: 8,
    marginBottom: 10,
  },
  backChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.uiSubtle,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: c.text.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: { elevation: 3 },
      default: {},
    }),
  },
  backChipPressed: {
    opacity: 0.92,
  },
  title: {
    ...lightTheme.typography.styles.brandTitle,
    marginBottom: 8,
    marginTop: 32,
  },
  subtitle: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: C.textSecondary,
    marginBottom: 28,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 48,
    justifyContent: "space-between",
    paddingHorizontal: 14,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.uiSubtle,
    borderRadius: C.radiusInput,
  },
  countryEmoji: {
    fontSize: 16,
  },
  phoneInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 18,
    color: C.textMain,
    borderRadius: C.radiusInput,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  tncRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 16,
  },
  tncText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 20,
    color: C.textSecondary,
  },
  tncLink: {
    color: C.textMain,
    textDecorationLine: "underline",
  },
  spacer: {
    flex: 1,
    minHeight: 24,
  },
  footer: {
    width: "100%",
    alignItems: "center",
    marginTop: 28,
  },
  cta: {
    width: "100%",
    maxWidth: 350,
    height: 48,
    borderRadius: C.radiusPill,
    backgroundColor: C.buttonSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  ctaDisabled: {
    opacity: 0.45,
  },
  ctaLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 24,
    color: C.buttonText,
  },
});
