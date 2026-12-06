import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  Fraunces_400Regular,
  Fraunces_500Medium,
  Fraunces_600SemiBold,
  Fraunces_700Bold,
} from '@expo-google-fonts/fraunces';

/** Pass to `useFonts` (see `app/_layout.tsx`). */
export const plusJakartaFontSources = {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} as const;

/** Pass to `useFonts` alongside `plusJakartaFontSources` (see `app/_layout.tsx`). */
export const frauncesFontSources = {
  Fraunces_400Regular,
  Fraunces_500Medium,
  Fraunces_600SemiBold,
  Fraunces_700Bold,
} as const;

/** All app font assets for a single `useFonts` call. */
export const appFontSources = {
  ...plusJakartaFontSources,
  ...frauncesFontSources,
} as const;

/**
 * Registered `fontFamily` names after `useFonts(appFontSources)` — use for UI/body copy.
 */
export const FontFamily = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

/**
 * Fraunces serif display family — registered via `appFontSources`.
 * Prefer `theme.typography.fonts.display` / `theme.typography.styles.brandTitle` in components.
 */
export const FrauncesFamily = {
  regular: 'Fraunces_400Regular',
  medium: 'Fraunces_500Medium',
  semiBold: 'Fraunces_600SemiBold',
  bold: 'Fraunces_700Bold',
} as const;
