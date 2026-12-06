import { lightColors as c } from '@/constants/theme';

/**
 * Host “Add vehicle” / “Quick booking” — colors from `@/constants/theme`.
 */
export const HF = {
  accent: c.brand.primary,
  accentText: c.text.onPrimary,
  accentSoft: c.ui.tabHighlight,
  accentSoftBorder: c.border.strong,
  accentDeep: c.ui.tabRail,
  accentDeepDark: c.brand.primaryDark,
  canvas: c.background.app,
  card: c.background.card,
  inputBg: c.background.input,
  innerWell: c.background.input,
  textMain: c.text.primary,
  textMuted: c.text.secondary,
  textSubtle: c.text.tertiary,
  border: c.border.default,
  closeBg: c.background.input,
  greenBanner: c.ui.tabHighlight,
  greenBannerBorder: c.border.strong,
  greenText: c.ui.tabRail,
  greenTextStrong: c.text.primary,
  danger: c.status.errorText,
  white: c.background.card,
} as const;
