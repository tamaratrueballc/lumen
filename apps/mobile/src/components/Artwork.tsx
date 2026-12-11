import { useId } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

/**
 * Soft abstract artwork drawn in code (no photos, so there is nothing to license).
 * Used where a picture would go until licensed images exist. Purely decorative:
 * hidden from screen readers.
 */
export type ArtworkVariant = 'dawn' | 'sand' | 'sage' | 'forest' | 'night' | 'earth';

interface Palette {
  /** Top → bottom base gradient. */
  stops: readonly [string, string, string];
  /** Soft light. */
  glow: string;
  glowOpacity: number;
  glowAt: { cx: number; cy: number };
  /** Optional hills: far and near. */
  hills?: readonly [string, string];
}

const PALETTES: Record<ArtworkVariant, Palette> = {
  dawn: {
    stops: ['#F3E7CC', '#EAD6AE', '#D9C29A'],
    glow: '#FCF4DF',
    glowOpacity: 0.95,
    glowAt: { cx: 50, cy: 42 },
    hills: ['#D2BC94', '#AFBCA8'],
  },
  sand: {
    stops: ['#EEDFC0', '#D9C29A', '#A9B5A3'],
    glow: '#FBF1DC',
    glowOpacity: 0.8,
    glowAt: { cx: 35, cy: 35 },
  },
  // `sage`, `earth`, `forest` and `night` stay dark enough at the bottom for white text.
  sage: {
    stops: ['#3A5444', '#4F6A58', '#6B7563'],
    glow: '#D8D9C0',
    glowOpacity: 0.35,
    glowAt: { cx: 75, cy: 25 },
  },
  earth: {
    stops: ['#5A4A33', '#6E5B41', '#7A6A55'],
    glow: '#E6D3AC',
    glowOpacity: 0.35,
    glowAt: { cx: 30, cy: 20 },
  },
  // Text sits on the lower-left of `forest` and `night`: those corners stay dark enough
  // for white text (≥ 4.5:1).
  forest: {
    stops: ['#2C4337', '#3E5646', '#5F5E4B'],
    glow: '#C9CEB4',
    glowOpacity: 0.4,
    glowAt: { cx: 78, cy: 22 },
  },
  night: {
    stops: ['#22303A', '#2E3D45', '#5A5547'],
    glow: '#B8BCB0',
    glowOpacity: 0.3,
    glowAt: { cx: 70, cy: 45 },
  },
};

export interface ArtworkProps {
  variant: ArtworkVariant;
  /** Draw two soft hills along the bottom. Defaults to the variant's choice. */
  hills?: boolean;
  radius?: number;
  /** Fade the bottom third into this colour (the screen background). */
  fadeTo?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export function Artwork({ variant, hills, radius = 0, fadeTo, style, children }: ArtworkProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const p = PALETTES[variant];
  const showHills = (hills ?? true) && p.hills;
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={`base${id}`} x1="0" y1="0" x2="0.3" y2="1">
              <Stop offset="0" stopColor={p.stops[0]} />
              <Stop offset="0.55" stopColor={p.stops[1]} />
              <Stop offset="1" stopColor={p.stops[2]} />
            </LinearGradient>
            <RadialGradient id={`glow${id}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={p.glow} stopOpacity={p.glowOpacity} />
              <Stop offset="1" stopColor={p.glow} stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id={`fade${id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={fadeTo ?? '#000'} stopOpacity={0} />
              <Stop offset="1" stopColor={fadeTo ?? '#000'} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#base${id})`} />
          <Ellipse cx={p.glowAt.cx} cy={p.glowAt.cy} rx="45" ry="40" fill={`url(#glow${id})`} />
          {showHills && p.hills ? (
            <>
              <Path d="M0 72 Q 45 52 100 66 L100 100 L0 100 Z" fill={p.hills[0]} />
              <Path d="M0 84 Q 35 74 100 88 L100 100 L0 100 Z" fill={p.hills[1]} />
            </>
          ) : null}
          {fadeTo ? <Rect x="0" y="70" width="100" height="30" fill={`url(#fade${id})`} /> : null}
        </Svg>
      </View>
      {children}
    </View>
  );
}
