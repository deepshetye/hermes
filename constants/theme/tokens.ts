import { FontFamily, FrauncesFamily } from "@/constants/fonts";
import type { TextStyle } from "react-native";

/* -------------------------------------------------------------------------- */
/* Raw primitives — only referenced inside token definitions                  */
/* -------------------------------------------------------------------------- */

/**
 * Global brand palette — the app's named colors. Import `palette` anywhere:
 *   import { palette } from '@/constants/theme';
 * Everything below (brand, backgrounds, text, UI) derives from these.
 * Note: the brief listed `secondary-black` twice; per JS last-wins it resolves
 * to #394052, so #292928 is intentionally dropped.
 */
export const palette = {
  primaryBlue: "#F4FBFE",
  secondaryBlue: "#C5DFFC",
  tertiaryBlue: "#3F4C6A",
  quaternaryBlue: "#02277C",
  primaryBlack: "#424242",
  secondaryBlack: "#394052",
  quaternaryBlack: "#1A1A1A",
  disabledGray: "#F4F4F6",
  // derived shades needed for pressed states + dark-mode contrast
  quaternaryBlueDark: "#021C5C",
  secondaryBlueSoft: "#E4F0FD",
} as const;

export type Palette = typeof palette;

const primitive = {
  brandPrimary: palette.quaternaryBlue,
  brandPrimaryDark: palette.quaternaryBlueDark,
  brandPrimaryLight: palette.secondaryBlue,
  brandAccent: palette.tertiaryBlue,
  brandAccentDark: palette.secondaryBlack,
  brandAccentLight: palette.secondaryBlueSoft,
  white: "#FFFFFF",
  black: "#000000",
  onboardingBg: palette.quaternaryBlack,
  ratingStar: "#FFB020",
  verifiedBadge: palette.quaternaryBlue,
  avatarBg: palette.secondaryBlue,
  avatarText: palette.quaternaryBlue,
  providerPill: palette.quaternaryBlack,
  // Semantic success green (the previous brand color). Status / "go" states stay
  // green regardless of the blue brand, so bg/text pairings stay legible.
  successGreen: "#16B573",
  successGreenDark: "#0E9A60",
  successGreenLight: "#E8F8F1",
  // Lighter brand tone for dark surfaces where the deep blue lacks contrast.
  brandOnDark: palette.secondaryBlue,
} as const;

/* -------------------------------------------------------------------------- */
/* Color token types                                                          */
/* -------------------------------------------------------------------------- */

export interface BrandColors {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  accent: string;
  accentDark: string;
  accentLight: string;
}

export interface BackgroundColors {
  app: string;
  card: string;
  cardElevated: string;
  overlay: string;
  input: string;
}

export interface TextColors {
  primary: string;
  secondary: string;
  tertiary: string;
  inverse: string;
  placeholder: string;
  disabled: string;
  link: string;
  onPrimary: string;
  onAccent: string;
}

export interface BorderColors {
  default: string;
  strong: string;
  focus: string;
}

export interface StatusColors {
  successBg: string;
  successText: string;
  successIcon: string;
  warningBg: string;
  warningText: string;
  warningIcon: string;
  errorBg: string;
  errorText: string;
  errorIcon: string;
  infoBg: string;
  infoText: string;
  infoIcon: string;
}

export interface TripStatusColors {
  requested: { bg: string; text: string; icon: string };
  confirmed: { bg: string; text: string; icon: string };
  ongoing: { bg: string; text: string; icon: string };
  completed: { bg: string; text: string; icon: string };
  cancelled: { bg: string; text: string; icon: string };
}

export interface UiColors {
  tabBarActive: string;
  tabBarInactive: string;
  tabBarBg: string;
  headerBg: string;
  shimmerBase: string;
  shimmerHighlight: string;
  mapPin: string;
  hostBadge: string;
  comingSoonChip: { bg: string; text: string };
  ratingStar: string;
  verifiedBadge: string;
  avatarBg: string;
  avatarText: string;
  providerPill: string;
  providerPillText: string;
  switchTrackOff: string;
  switchThumb: string;
  imagePlaceholder: string;
  scrimLight: string;
  scrimDark: string;
  tabHighlight: string;
  tabRail: string;
  orbMint: string;
  orbSky: string;
  onboardingBg: string;
  onboardingOverlayStart: string;
  onboardingOverlayEnd: string;
  onboardingMuted: string;
  onboardingSkip: string;
  glassSurface: string;
  glassBorder: string;
  modalGrab: string;
  hostRequestedBg: string;
  hostRequestedText: string;
  hostRequestedBorder: string;
  hostBlockedBg: string;
  hostBlockedText: string;
}

export interface ColorTokens {
  brand: BrandColors;
  background: BackgroundColors;
  text: TextColors;
  border: BorderColors;
  status: StatusColors;
  trip: TripStatusColors;
  ui: UiColors;
}

/* -------------------------------------------------------------------------- */
/* Light & dark color maps                                                    */
/* -------------------------------------------------------------------------- */

const brand: BrandColors = {
  primary: primitive.brandPrimary,
  primaryDark: primitive.brandPrimaryDark,
  primaryLight: primitive.brandPrimaryLight,
  accent: primitive.brandAccent,
  accentDark: primitive.brandAccentDark,
  accentLight: primitive.brandAccentLight,
};

export const lightColors: ColorTokens = {
  brand,
  background: {
    app: palette.primaryBlue,
    card: "#FFFFFF",
    cardElevated: "#FFFFFF",
    overlay: "rgba(0, 0, 0, 0.45)",
    input: palette.disabledGray,
  },
  text: {
    primary: palette.quaternaryBlack,
    secondary: palette.primaryBlack,
    tertiary: "#9AA0A6",
    inverse: "#FFFFFF",
    placeholder: "#ADADB8",
    disabled: "#C4C7D0",
    link: primitive.brandAccent,
    onPrimary: "#FFFFFF",
    onAccent: "#FFFFFF",
  },
  border: {
    default: "#E0E3EB",
    strong: "#C4C7D0",
    focus: primitive.brandPrimary,
  },
  status: {
    successBg: primitive.successGreenLight,
    successText: primitive.successGreenDark,
    successIcon: primitive.successGreenDark,
    warningBg: "#FFF8E6",
    warningText: "#D18F00",
    warningIcon: primitive.ratingStar,
    errorBg: "#FFECEC",
    errorText: "#D63A3A",
    errorIcon: "#FF5C5C",
    infoBg: "#EBF2FF",
    infoText: "#3178C6",
    infoIcon: "#3178C6",
  },
  trip: {
    requested: { bg: "#EBF2FF", text: "#3178C6", icon: "#3178C6" },
    confirmed: {
      bg: primitive.successGreenLight,
      text: primitive.successGreenDark,
      icon: primitive.successGreenDark,
    },
    ongoing: { bg: primitive.successGreen, text: "#FFFFFF", icon: "#FFFFFF" },
    completed: { bg: "#F0F0F6", text: "#5F6368", icon: "#5F6368" },
    cancelled: { bg: "#FFECEC", text: "#D63A3A", icon: "#FF5C5C" },
  },
  ui: {
    tabBarActive: brand.primary,
    tabBarInactive: "#9AA0A6",
    tabBarBg: "#FFFFFF",
    headerBg: "#FFFFFF",
    shimmerBase: "#E8E8EE",
    shimmerHighlight: "#F5F5FA",
    mapPin: brand.primary,
    hostBadge: brand.accent,
    comingSoonChip: { bg: brand.accentLight, text: brand.accent },
    ratingStar: primitive.ratingStar,
    verifiedBadge: primitive.verifiedBadge,
    avatarBg: primitive.avatarBg,
    avatarText: primitive.avatarText,
    providerPill: primitive.providerPill,
    providerPillText: primitive.white,
    switchTrackOff: "#D4D9E0",
    switchThumb: "#FFFFFF",
    imagePlaceholder: "#E8E8EE",
    scrimLight: "rgba(255, 255, 255, 0.92)",
    scrimDark: "rgba(0, 0, 0, 0.4)",
    tabHighlight: brand.primaryLight,
    tabRail: brand.primaryDark,
    orbMint: "rgba(2, 39, 124, 0.10)",
    orbSky: "rgba(197, 223, 252, 0.35)",
    onboardingBg: primitive.onboardingBg,
    onboardingOverlayStart: "rgba(37, 37, 37, 0.55)",
    onboardingOverlayEnd: "rgba(28, 28, 28, 0.92)",
    onboardingMuted: "rgba(255, 255, 255, 0.82)",
    onboardingSkip: "rgba(255, 255, 255, 0.88)",
    glassSurface: "rgba(255, 255, 255, 0.72)",
    glassBorder: "rgba(3, 27, 28, 0.06)",
    modalGrab: "#DDE1E8",
    hostRequestedBg: brand.accentLight,
    hostRequestedText: brand.accentDark,
    hostRequestedBorder: palette.secondaryBlue,
    hostBlockedBg: "#FFF8E6",
    hostBlockedText: "#D18F00",
  },
};

export const darkColors: ColorTokens = {
  brand,
  background: {
    app: "#0F0F12",
    card: "#1C1C22",
    cardElevated: "#242430",
    overlay: "rgba(0, 0, 0, 0.45)",
    input: "#23232E",
  },
  text: {
    primary: "#F0F0F5",
    secondary: "#8A8A96",
    tertiary: "#606070",
    inverse: "#202124",
    placeholder: "#4A4A58",
    disabled: "#3A3A48",
    link: primitive.brandOnDark,
    onPrimary: "#FFFFFF",
    onAccent: "#FFFFFF",
  },
  border: {
    default: "#2A2A35",
    strong: "#3C3C4A",
    focus: primitive.brandOnDark,
  },
  status: {
    successBg: "#0E2E22",
    successText: primitive.successGreen,
    successIcon: primitive.successGreen,
    warningBg: "#2E2200",
    warningText: "#D18F00",
    warningIcon: primitive.ratingStar,
    errorBg: "#2E0A0A",
    errorText: "#D63A3A",
    errorIcon: "#FF5C5C",
    infoBg: "#0E1E40",
    infoText: "#3178C6",
    infoIcon: "#3178C6",
  },
  trip: {
    requested: { bg: "#0E1E40", text: "#3178C6", icon: "#3178C6" },
    confirmed: {
      bg: "#0E2E22",
      text: primitive.successGreen,
      icon: primitive.successGreen,
    },
    ongoing: { bg: primitive.successGreen, text: "#FFFFFF", icon: "#FFFFFF" },
    completed: { bg: "#23232E", text: "#8A8A96", icon: "#8A8A96" },
    cancelled: { bg: "#2E0A0A", text: "#D63A3A", icon: "#FF5C5C" },
  },
  ui: {
    tabBarActive: primitive.brandOnDark,
    tabBarInactive: "#606070",
    tabBarBg: "#1C1C22",
    headerBg: "#1C1C22",
    shimmerBase: "#1E1E28",
    shimmerHighlight: "#2A2A38",
    mapPin: primitive.brandOnDark,
    hostBadge: primitive.brandOnDark,
    comingSoonChip: { bg: "#0E1E40", text: primitive.brandOnDark },
    ratingStar: primitive.ratingStar,
    verifiedBadge: primitive.brandOnDark,
    avatarBg: "#0E1E40",
    avatarText: primitive.brandOnDark,
    providerPill: "#F0F0F5",
    providerPillText: "#202124",
    switchTrackOff: "#3C3C4A",
    switchThumb: "#FFFFFF",
    imagePlaceholder: "#1E1E28",
    scrimLight: "rgba(28, 28, 34, 0.92)",
    scrimDark: "rgba(0, 0, 0, 0.55)",
    tabHighlight: "#0E1E40",
    tabRail: primitive.brandOnDark,
    orbMint: "rgba(2, 39, 124, 0.22)",
    orbSky: "rgba(197, 223, 252, 0.16)",
    onboardingBg: primitive.onboardingBg,
    onboardingOverlayStart: "rgba(37, 37, 37, 0.55)",
    onboardingOverlayEnd: "rgba(28, 28, 28, 0.92)",
    onboardingMuted: "rgba(255, 255, 255, 0.82)",
    onboardingSkip: "rgba(255, 255, 255, 0.88)",
    glassSurface: "rgba(28, 28, 34, 0.72)",
    glassBorder: "rgba(240, 240, 245, 0.08)",
    modalGrab: "#3C3C4A",
    hostRequestedBg: "#0E1E40",
    hostRequestedText: primitive.brandOnDark,
    hostRequestedBorder: "#1E3A6B",
    hostBlockedBg: "#2E2200",
    hostBlockedText: "#D18F00",
  },
};

/* -------------------------------------------------------------------------- */
/* Typography, spacing, radius, shadows, animation                            */
/* -------------------------------------------------------------------------- */

export interface Typography {
  fonts: {
    regular: string;
    medium: string;
    semiBold: string;
    bold: string;
    /** Fraunces serif — marketing / display headlines */
    display: string;
    displayBold: string;
  };
  sizes: {
    xs: number;
    sm: number;
    base: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
    display: number;
  };
  lineHeights: {
    tight: number;
    normal: number;
    relaxed: number;
  };
  weights: {
    regular: TextStyle["fontWeight"];
    medium: TextStyle["fontWeight"];
    semiBold: TextStyle["fontWeight"];
    bold: TextStyle["fontWeight"];
  };
  styles: {
    displayTitle: TextStyle;
    heroTitle: TextStyle;
    brandTitle: TextStyle;
    sectionTitle: TextStyle;
    cardTitle: TextStyle;
    bodyLarge: TextStyle;
    body: TextStyle;
    bodySmall: TextStyle;
    label: TextStyle;
    labelSmall: TextStyle;
    caption: TextStyle;
    overline: TextStyle;
    buttonLarge: TextStyle;
    buttonMedium: TextStyle;
    buttonSmall: TextStyle;
    pricePrimary: TextStyle;
    priceSecondary: TextStyle;
    statusPill: TextStyle;
    inputText: TextStyle;
    inputLabel: TextStyle;
    inputHelper: TextStyle;
    link: TextStyle;
    navLabel: TextStyle;
  };
}

const typographySizes = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 24,
  xxl: 30,
  display: 36,
} as const;

const typographyWeights = {
  regular: "400" as const,
  medium: "500" as const,
  semiBold: "600" as const,
  bold: "700" as const,
};

function buildTypographyStyles(mode: "light" | "dark"): Typography["styles"] {
  const textPrimary =
    mode === "light" ? lightColors.text.primary : darkColors.text.primary;
  const textSecondary =
    mode === "light" ? lightColors.text.secondary : darkColors.text.secondary;
  const textTertiary =
    mode === "light" ? lightColors.text.tertiary : darkColors.text.tertiary;
  const link = lightColors.text.link;

  return {
    displayTitle: {
      fontFamily: FrauncesFamily.bold,
      fontSize: typographySizes.display,
      fontWeight: typographyWeights.bold,
      lineHeight: typographySizes.display * 1.2,
      color: textPrimary,
    },
    heroTitle: {
      fontFamily: FrauncesFamily.semiBold,
      fontSize: typographySizes.xxl,
      fontWeight: typographyWeights.semiBold,
      lineHeight: typographySizes.xxl * 1.2,
      color: textPrimary,
    },
    brandTitle: {
      fontFamily: FrauncesFamily.semiBold,
      fontSize: typographySizes.lg,
      fontWeight: typographyWeights.semiBold,
      lineHeight: 28,
      color: textPrimary,
    },
    sectionTitle: {
      fontFamily: FontFamily.semiBold,
      fontSize: typographySizes.lg,
      fontWeight: typographyWeights.semiBold,
      lineHeight: typographySizes.lg * 1.3,
      color: textPrimary,
    },
    cardTitle: {
      fontFamily: FontFamily.semiBold,
      fontSize: typographySizes.md,
      fontWeight: typographyWeights.semiBold,
      lineHeight: typographySizes.md * 1.3,
      color: textPrimary,
    },
    bodyLarge: {
      fontFamily: FontFamily.regular,
      fontSize: typographySizes.md,
      fontWeight: typographyWeights.regular,
      lineHeight: typographySizes.md * 1.5,
      color: textPrimary,
    },
    body: {
      fontFamily: FontFamily.regular,
      fontSize: typographySizes.base,
      fontWeight: typographyWeights.regular,
      lineHeight: typographySizes.base * 1.5,
      color: textPrimary,
    },
    bodySmall: {
      fontFamily: FontFamily.regular,
      fontSize: typographySizes.sm,
      fontWeight: typographyWeights.regular,
      lineHeight: typographySizes.sm * 1.5,
      color: textSecondary,
    },
    label: {
      fontFamily: FontFamily.medium,
      fontSize: typographySizes.sm,
      fontWeight: typographyWeights.medium,
      lineHeight: typographySizes.sm * 1.4,
      color: textPrimary,
    },
    labelSmall: {
      fontFamily: FontFamily.medium,
      fontSize: typographySizes.xs,
      fontWeight: typographyWeights.medium,
      lineHeight: typographySizes.xs * 1.4,
      color: textSecondary,
    },
    caption: {
      fontFamily: FontFamily.regular,
      fontSize: typographySizes.xs,
      fontWeight: typographyWeights.regular,
      lineHeight: typographySizes.xs * 1.4,
      color: textTertiary,
    },
    overline: {
      fontFamily: FontFamily.semiBold,
      fontSize: typographySizes.xs,
      fontWeight: typographyWeights.semiBold,
      lineHeight: typographySizes.xs * 1.4,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: textTertiary,
    },
    buttonLarge: {
      fontFamily: FontFamily.semiBold,
      fontSize: typographySizes.md,
      fontWeight: typographyWeights.semiBold,
      lineHeight: typographySizes.md * 1.2,
    },
    buttonMedium: {
      fontFamily: FontFamily.semiBold,
      fontSize: typographySizes.base,
      fontWeight: typographyWeights.semiBold,
      lineHeight: typographySizes.base * 1.2,
    },
    buttonSmall: {
      fontFamily: FontFamily.medium,
      fontSize: typographySizes.sm,
      fontWeight: typographyWeights.medium,
      lineHeight: typographySizes.sm * 1.2,
    },
    pricePrimary: {
      fontFamily: FontFamily.bold,
      fontSize: typographySizes.lg,
      fontWeight: typographyWeights.bold,
      lineHeight: typographySizes.lg * 1.2,
      color: textPrimary,
    },
    priceSecondary: {
      fontFamily: FontFamily.medium,
      fontSize: typographySizes.sm,
      fontWeight: typographyWeights.medium,
      lineHeight: typographySizes.sm * 1.3,
      color: textSecondary,
    },
    statusPill: {
      fontFamily: FontFamily.semiBold,
      fontSize: typographySizes.xs,
      fontWeight: typographyWeights.semiBold,
      lineHeight: typographySizes.xs * 1.3,
    },
    inputText: {
      fontFamily: FontFamily.regular,
      fontSize: typographySizes.base,
      fontWeight: typographyWeights.regular,
      lineHeight: typographySizes.base * 1.4,
      color: textPrimary,
    },
    inputLabel: {
      fontFamily: FontFamily.medium,
      fontSize: typographySizes.sm,
      fontWeight: typographyWeights.medium,
      lineHeight: typographySizes.sm * 1.4,
      color: textSecondary,
    },
    inputHelper: {
      fontFamily: FontFamily.regular,
      fontSize: typographySizes.xs,
      fontWeight: typographyWeights.regular,
      lineHeight: typographySizes.xs * 1.4,
      color: textTertiary,
    },
    link: {
      fontFamily: FontFamily.medium,
      fontSize: typographySizes.base,
      fontWeight: typographyWeights.medium,
      lineHeight: typographySizes.base * 1.4,
      color: link,
    },
    navLabel: {
      fontFamily: FontFamily.medium,
      fontSize: typographySizes.sm,
      fontWeight: typographyWeights.medium,
      lineHeight: typographySizes.sm * 1.3,
    },
  };
}

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  section: 48,
  screen: 16,
  cardPadding: 16,
} as const;

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
  card: 16,
  button: 12,
  input: 10,
  avatar: 999,
  modal: 24,
} as const;

export interface ShadowStyle {
  elevation: number;
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
}

export interface Shadows {
  none: ShadowStyle;
  xs: ShadowStyle;
  sm: ShadowStyle;
  md: ShadowStyle;
  lg: ShadowStyle;
  xl: ShadowStyle;
}

function buildShadows(mode: "light" | "dark"): Shadows {
  const shadowColor =
    mode === "dark" ? primitive.brandPrimary : primitive.black;

  const make = (
    elevation: number,
    height: number,
    opacity: number,
    radius: number,
  ): ShadowStyle => ({
    elevation,
    shadowColor,
    shadowOffset: { width: 0, height },
    shadowOpacity: mode === "dark" ? opacity : opacity,
    shadowRadius: radius,
  });

  return {
    none: {
      elevation: 0,
      shadowColor: "transparent",
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
    },
    xs: make(1, 1, mode === "dark" ? 0.08 : 0.06, 2),
    sm: make(2, 2, mode === "dark" ? 0.08 : 0.08, 4),
    md: make(4, 4, mode === "dark" ? 0.1 : 0.1, 8),
    lg: make(8, 6, mode === "dark" ? 0.12 : 0.13, 16),
    xl: make(16, 8, mode === "dark" ? 0.16 : 0.16, 24),
  };
}

export const animation = {
  duration: {
    instant: 100,
    fast: 200,
    normal: 300,
    slow: 500,
    verySlow: 800,
  },
  easing: {
    standard: "ease-in-out",
    decelerate: "ease-out",
    accelerate: "ease-in",
    spring: "spring",
  },
} as const;

/* -------------------------------------------------------------------------- */
/* Theme object                                                               */
/* -------------------------------------------------------------------------- */

export type ThemeMode = "light" | "dark";

export interface Theme {
  mode: ThemeMode;
  colors: ColorTokens;
  typography: Typography;
  spacing: typeof spacing;
  radius: typeof radius;
  shadows: Shadows;
  animation: typeof animation;
}

function buildTheme(mode: ThemeMode): Theme {
  return {
    mode,
    colors: mode === "light" ? lightColors : darkColors,
    typography: {
      fonts: {
        regular: FontFamily.regular,
        medium: FontFamily.medium,
        semiBold: FontFamily.semiBold,
        bold: FontFamily.bold,
        display: FrauncesFamily.semiBold,
        displayBold: FrauncesFamily.bold,
      },
      sizes: typographySizes,
      lineHeights: { tight: 1.2, normal: 1.5, relaxed: 1.75 },
      weights: typographyWeights,
      styles: buildTypographyStyles(mode),
    },
    spacing,
    radius,
    shadows: buildShadows(mode),
    animation,
  };
}

export const lightTheme = buildTheme("light");
export const darkTheme = buildTheme("dark");

/* -------------------------------------------------------------------------- */
/* Backward-compatible flat palettes                                          */
/* -------------------------------------------------------------------------- */

/** Build flat search-screen palette from a theme (Figma rider search parity). */
export function getSearchScreenColors(theme: Theme) {
  const c = theme.colors;
  return {
    canvas: c.background.app,
    bg: c.background.card,
    textMain: c.text.primary,
    textSecondary: c.text.secondary,
    textSubtle: c.text.tertiary,
    uiSubtle: c.background.input,
    cardBorder: c.border.default,
    buttonSurface: c.brand.primary,
    buttonText: c.text.onPrimary,
    tabActive: c.text.primary,
    link: c.text.link,
    tabRailDark: c.ui.tabRail,
    tabSlime: c.ui.tabHighlight,
    tabLabelIdle: c.ui.tabBarInactive,
    tabBorder: c.border.strong,
    orbMint: c.ui.orbMint,
    orbSky: c.ui.orbSky,
  } as const;
}

export type SearchScreenColors = ReturnType<typeof getSearchScreenColors>;

/** Static light-mode search palette for module-level StyleSheets. */
export const searchScreen = getSearchScreenColors(lightTheme);

/** @deprecated Use `searchScreen` or `getSearchScreenColors(theme)` */
export const SEARCH_PALETTE = searchScreen;

/** @deprecated Use `SearchScreenColors` */
export type SearchPalette = SearchScreenColors;

/** Legacy Expo template colors — derived from semantic tokens. */
export const Colors = {
  light: {
    text: lightColors.text.primary,
    background: lightColors.background.card,
    tint: lightColors.brand.primary,
    icon: lightColors.text.secondary,
    tabIconDefault: lightColors.ui.tabBarInactive,
    tabIconSelected: lightColors.brand.primary,
  },
  dark: {
    text: darkColors.text.primary,
    background: darkColors.background.card,
    tint: darkColors.brand.primary,
    icon: darkColors.text.secondary,
    tabIconDefault: darkColors.ui.tabBarInactive,
    tabIconSelected: darkColors.brand.primary,
  },
} as const;

/* -------------------------------------------------------------------------- */
/* Type helpers                                                               */
/* -------------------------------------------------------------------------- */

export type ColorKeys = keyof ColorTokens;
export type SpacingKeys = keyof typeof spacing;
export type RadiusKeys = keyof typeof radius;

/*
 * USAGE
 * -----
 * 1. Wrap app: <ProduxThemeProvider>{children}</ProduxThemeProvider>
 * 2. In components: const { theme, toggleTheme, isDark } = useTheme();
 * 3. Colors: theme.colors.brand.primary
 * 4. Status pill: theme.colors.status.successBg
 * 5. Spacing: theme.spacing.base
 * 6. Shadow: ...theme.shadows.md
 * 7. Tokens are mode-aware — no manual light/dark checks in components.
 */
