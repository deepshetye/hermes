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
  uiBorder: c.border.strong,
  buttonSurface: c.brand.primary,
  buttonText: c.text.onPrimary,
  radiusPill: 24,
};

/** Matches design “09:44s” — change for product policy */
const RESEND_COOLDOWN_SECONDS = 9 * 60 + 44;
const OTP_CELL_SIZE = 52;
const OTP_GAP = 10;
const OTP_COUNT = 6;

function maskPhone(digits: string) {
  if (digits.length <= 4) return digits;
  return `•••• ${digits.slice(-4)}`;
}

function formatMmSs(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function normalizeOtp(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, OTP_COUNT);
}

function otpErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (/Incorrect OTP code/i.test(message)) {
    return "That OTP is invalid. Please check the code and try again.";
  }
  if (/OTP has expired/i.test(message)) {
    return "This OTP has expired. Please request a new code.";
  }
  if (/No OTP requested/i.test(message)) {
    return "No OTP request found for this number. Please resend the code.";
  }
  if (/Session expired/i.test(message)) {
    return "Your session expired. Please sign in again.";
  }
  return "We couldn't verify the code right now. Please try again.";
}

export function OtpVerificationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { verifyOtp } = useSession();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const { phone: phoneParam } = useLocalSearchParams<{
    phone?: string | string[];
  }>();
  const phoneDigits = useMemo(() => {
    const raw = Array.isArray(phoneParam) ? phoneParam[0] : phoneParam;
    return typeof raw === "string" ? raw.replace(/\D/g, "") : "";
  }, [phoneParam]);
  const [code, setCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (phoneDigits.length !== 10) {
      router.replace("/(auth)/sign-in");
    }
  }, [phoneDigits, router]);

  const countdownActive = secondsLeft > 0;
  useEffect(() => {
    if (!countdownActive) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [countdownActive]);

  const onBack = useCallback(() => {
    router.back();
  }, [router]);

  const onVerify = useCallback(async () => {
    if (code.replace(/\D/g, "").length < OTP_COUNT) return;
    try {
      setVerifying(true);
      const user = await verifyOtp(phoneDigits, code);
      if (user.firstName && user.lastName) {
        router.replace("/(app)/(tabs)/home");
        return;
      }
      router.replace({
        pathname: "/(auth)/name",
        params: { phone: phoneDigits },
      });
    } catch (error) {
      setCode("");
      inputRef.current?.focus();
      Alert.alert("Verification failed", otpErrorMessage(error));
    } finally {
      setVerifying(false);
    }
  }, [code, phoneDigits, router, verifyOtp]);

  const onOtpChange = useCallback((t: string) => {
    setCode(normalizeOtp(t));
  }, []);

  useFocusEffect(
    useCallback(() => {
      const raf = requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }, []),
  );

  const digitsOnly = code.replace(/\D/g, "");

  useEffect(() => {
    if (digitsOnly.length === OTP_COUNT && !verifying) {
      void onVerify();
    }
  }, [digitsOnly, onVerify, verifying]);

  const onResend = useCallback(() => {
    setCode("");
    setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    // Wire resend OTP API here
  }, []);

  const canVerify = code.replace(/\D/g, "").length === OTP_COUNT && !verifying;

  if (phoneDigits.length !== 10) {
    return null;
  }

  const activeCellIndex = Math.min(digitsOnly.length, OTP_COUNT - 1);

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

        <Text style={styles.title}>Enter your verification code</Text>
        <Text style={styles.subtitle}>
          We sent a code to {phoneDigits}. Enter the 6-digit code to continue.
        </Text>

        <View style={styles.otpTapArea}>
          <Pressable
            style={styles.otpRow}
            onPress={() => inputRef.current?.focus()}
          >
            {Array.from({ length: OTP_COUNT }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.otpCell,
                  i === activeCellIndex && styles.otpCellActive,
                ]}
              >
                <Text style={styles.otpDigit}>{digitsOnly[i] ?? ""}</Text>
              </View>
            ))}
          </Pressable>
          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={onOtpChange}
            keyboardType={Platform.OS === "ios" ? "default" : "number-pad"}
            inputMode="numeric"
            autoFocus
            autoComplete={
              Platform.OS === "android" ? "sms-otp" : "one-time-code"
            }
            textContentType="oneTimeCode"
            importantForAutofill="yes"
            autoCorrect={false}
            spellCheck={false}
            caretHidden
            style={styles.hiddenInput}
            selectionColor={C.textMain}
          />
        </View>

        <View style={styles.resendBlock}>
          <Text style={styles.resendText}>Didn't recieve OTP?</Text>
          {secondsLeft > 0 ? (
            <Text style={styles.resendCountdown}>
              {formatMmSs(secondsLeft)}s
            </Text>
          ) : (
            <Pressable onPress={onResend} hitSlop={8}>
              <Text style={styles.resendCountdown}>Resend code</Text>
            </Pressable>
          )}
        </View>

        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}
        >
          <Pressable
            onPress={onVerify}
            disabled={!canVerify}
            style={({ pressed }) => [
              styles.cta,
              !canVerify && styles.ctaDisabled,
              pressed && canVerify && styles.ctaPressed,
            ]}
          >
            <Text style={styles.ctaLabel}>
              {verifying ? "Verifying..." : "Verify"}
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
  otpTapArea: {
    position: "relative",
    alignSelf: "center",
    minHeight: OTP_CELL_SIZE,
    width: "100%",
    maxWidth: OTP_CELL_SIZE * OTP_COUNT + OTP_GAP * (OTP_COUNT - 1),
  },
  otpRow: {
    flexDirection: "row",
    gap: OTP_GAP,
    justifyContent: "center",
    alignItems: "center",
  },
  otpCell: {
    width: OTP_CELL_SIZE,
    height: OTP_CELL_SIZE,
    borderRadius: 16,
    backgroundColor: c.background.input,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  otpCellActive: {
    borderColor: C.buttonSurface,
    backgroundColor: c.brand.primaryLight,
  },
  otpDigit: {
    fontFamily: FontFamily.semiBold,
    fontSize: 22,
    color: C.textMain,
  },
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.02,
    fontSize: 1,
  },
  resendBlock: {
    flexDirection: "row",
    gap: 8,
    marginTop: 22,
    alignItems: "center",
  },
  resendText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: C.textSecondary,
  },
  resendCountdown: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: c.brand.accent,
    textDecorationLine: "underline",
    textDecorationColor: c.brand.accent,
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
