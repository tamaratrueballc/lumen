import { useId } from 'react';
import {
  Image,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { IllustrationName } from '@lumen/core';
import { useTheme } from '@/theme/ThemeProvider';

/** LUMEN's own watercolour illustrations (D-43), drawn from content/illustrations. */
const IMAGES: Record<IllustrationName, ImageSourcePropType> = {
  shepherd: require('../../assets/illustrations/shepherd.jpg'),
  lamp: require('../../assets/illustrations/lamp.jpg'),
  tree: require('../../assets/illustrations/tree.jpg'),
  hills: require('../../assets/illustrations/hills.jpg'),
  waters: require('../../assets/illustrations/waters.jpg'),
  stars: require('../../assets/illustrations/stars.jpg'),
  harp: require('../../assets/illustrations/harp.jpg'),
  rock: require('../../assets/illustrations/rock.jpg'),
};

export interface WatercolorProps {
  name: IllustrationName;
  radius?: number;
  /**
   * Text laid over it: 'dark' shades the whole picture so light text reads (WCAG AA);
   * 'fade' fades its lower part into this colour, for dark text on the screen background.
   */
  scrim?: 'dark' | { fade: string };
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/** A decorative picture: hidden from screen readers; in dark mode it is dimmed a little. */
export function Watercolor({ name, radius = 0, scrim, style, children }: WatercolorProps) {
  const { scheme } = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const fade = scrim && scrim !== 'dark' ? scrim.fade : null;
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      >
        <Image
          source={IMAGES[name]}
          resizeMode="cover"
          style={{ width: '100%', height: '100%' }}
          accessibilityIgnoresInvertColors
        />
        {scheme === 'dark' ? (
          <View
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.22)',
            }}
          />
        ) : null}
        {scrim === 'dark' ? (
          <View
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: 'rgba(22, 40, 32, 0.74)',
            }}
          />
        ) : null}
        {fade ? (
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{ position: 'absolute' }}
          >
            <Defs>
              <LinearGradient id={`fade${id}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={fade} stopOpacity={0} />
                <Stop offset="0.55" stopColor={fade} stopOpacity={0.82} />
                <Stop offset="1" stopColor={fade} stopOpacity={0.97} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="30" width="100" height="70" fill={`url(#fade${id})`} />
          </Svg>
        ) : null}
      </View>
      {children}
    </View>
  );
}
