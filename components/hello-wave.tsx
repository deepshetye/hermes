import Animated from 'react-native-reanimated';

import { FontFamily } from '@/constants/fonts';

export function HelloWave() {
  return (
    <Animated.Text
      style={{
        fontFamily: FontFamily.regular,
        fontSize: 28,
        lineHeight: 32,
        marginTop: -6,
        animationName: {
          '50%': { transform: [{ rotate: '25deg' }] },
        },
        animationIterationCount: 4,
        animationDuration: '300ms',
      }}>
      👋
    </Animated.Text>
  );
}
