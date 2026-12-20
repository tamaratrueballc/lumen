import { useId } from 'react';
import { Text, View } from 'react-native';
import Svg, { Defs, RadialGradient, LinearGradient, Rect, Stop } from 'react-native-svg';
import { fontFamilies } from '@lumen/ui-tokens';

export type VerseImageFormat = 'post' | 'story';
export type VerseImageStyle = 'forest' | 'cream';

/** Height ÷ width: 4:5 for a post, 9:16 for a reel or story. */
export const FORMAT_RATIO: Record<VerseImageFormat, number> = { post: 1.25, story: 16 / 9 };

const STYLES: Record<
  VerseImageStyle,
  { stops: readonly [string, string, string]; text: string; accent: string; rule: string }
> = {
  // Text colours keep at least 4.5:1 on their background (WCAG AA).
  forest: {
    stops: ['#456654', '#344D40', '#24362C'],
    text: '#F7F4ED',
    accent: '#D4C19A',
    rule: '#C5A978',
  },
  cream: {
    stops: ['#FBF8F1', '#F7F4ED', '#EFE9DC'],
    text: '#252D29',
    accent: '#6E5523',
    rule: '#C5A978',
  },
};

/**
 * The verse of the day as a picture to share (D-41): drawn in code with the app’s own fonts
 * (OFL) and colours, no photos. Every size is relative to the width, so the same layout is
 * shown small on screen and captured as a full-size image.
 */
export function VerseImage({
  width,
  format,
  look,
  date,
  quote,
  reference,
  brand,
  caption,
}: {
  width: number;
  format: VerseImageFormat;
  look: VerseImageStyle;
  date: string;
  /** The verse, already in quotation marks. */
  quote: string;
  /** "Psalm 23:6 · BSB" */
  reference: string;
  brand: string;
  caption: string;
}) {
  const id = useId().replace(/:/g, '');
  const s = STYLES[look];
  const u = width / 1080;
  const height = width * FORMAT_RATIO[format];
  const long = quote.length;
  const size =
    (long < 110 ? 64 : long < 170 ? 54 : long < 260 ? 46 : 38) *
    (format === 'story' ? 1.12 : 1) *
    u;
  const pad = (format === 'story' ? 110 : 90) * u;

  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={`base${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={s.stops[0]} />
            <Stop offset="0.55" stopColor={s.stops[1]} />
            <Stop offset="1" stopColor={s.stops[2]} />
          </LinearGradient>
          <RadialGradient id={`glow${id}`} cx="50%" cy="0%" r="80%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={look === 'forest' ? 0.1 : 0.5} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill={`url(#base${id})`} />
        <Rect width={width} height={height} fill={`url(#glow${id})`} />
      </Svg>
      <View
        style={{
          flex: 1,
          paddingVertical: pad,
          paddingHorizontal: 96 * u,
          justifyContent: 'space-between',
        }}
      >
        <View style={{ alignItems: 'center', gap: 28 * u }}>
          <Text
            allowFontScaling={false}
            style={{
              fontFamily: fontFamilies.sansSemiBold,
              fontSize: 30 * u,
              letterSpacing: 6 * u,
              color: s.accent,
              textTransform: 'uppercase',
            }}
          >
            {date}
          </Text>
          <View style={{ width: 90 * u, height: Math.max(1, 3 * u), backgroundColor: s.rule }} />
        </View>
        <View style={{ gap: 44 * u }}>
          <Text
            allowFontScaling={false}
            style={{
              fontFamily: fontFamilies.serifMedium,
              fontSize: size,
              lineHeight: size * 1.32,
              color: s.text,
              textAlign: 'center',
            }}
          >
            {quote}
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              fontFamily: fontFamilies.sansSemiBold,
              fontSize: 34 * u,
              color: s.accent,
              textAlign: 'center',
              letterSpacing: 1 * u,
            }}
          >
            {reference}
          </Text>
        </View>
        <View style={{ alignItems: 'center', gap: 10 * u }}>
          <Text
            allowFontScaling={false}
            style={{
              fontFamily: fontFamilies.sansSemiBold,
              fontSize: 24 * u,
              letterSpacing: 8 * u,
              color: s.accent,
            }}
          >
            {brand}
          </Text>
          <Text
            allowFontScaling={false}
            style={{ fontFamily: fontFamilies.sans, fontSize: 20 * u, color: s.accent }}
          >
            {caption}
          </Text>
        </View>
      </View>
    </View>
  );
}
