import { Colors } from '@/constants/theme';
import { useTheme } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark,
) {
  try {
    const { theme } = useTheme();
    const colorFromProps = props[theme.mode];
    if (colorFromProps) return colorFromProps;
    return Colors[theme.mode][colorName];
  } catch {
    const scheme = useColorScheme() ?? 'light';
    const colorFromProps = props[scheme];
    if (colorFromProps) return colorFromProps;
    return Colors[scheme][colorName];
  }
}
