import React from 'react';
import Svg, { Rect, Path, Circle, Line, G } from 'react-native-svg';

export type EmptyIllustrationVariant =
  | 'matches'
  | 'teams'
  | 'competitions'
  | 'streams'
  | 'search'
  | 'schedule'
  | 'notifications'
  | 'offline'
  | 'news';

interface EmptyStateIllustrationProps {
  variant: EmptyIllustrationVariant;
  width?: number;
  height?: number;
}

/**
 * Multi-layered dark-theme SVG illustrations combining BALLIVE's `#181426 / #231B38 / #7952FC`
 * surfaces with locally bundled MIT-licensed Tabler SVG paths (`assets/illustrations/tabler/`).
 */
export const EmptyStateIllustration: React.FC<EmptyStateIllustrationProps> = ({
  variant,
  width = 132,
  height = 98,
}) => {
  switch (variant) {
    case 'matches':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 98" fill="none">
          <Rect x="10" y="16" width="112" height="66" rx="16" fill="#181426" />
          <Rect x="22" y="28" width="28" height="30" rx="8" fill="#231B38" />
          <Rect x="82" y="28" width="28" height="30" rx="8" fill="#231B38" />
          <Circle cx="36" cy="43" r="8" fill="#322752" />
          <Circle cx="96" cy="43" r="8" fill="#322752" />
          <Rect x="54" y="34" width="24" height="14" rx="7" fill="#7650F6" />
          <Circle cx="66" cy="41" r="2.5" fill="#ECE9FA" />
          <Path d="M57 59 H75 V76 L66 71 L57 76 Z" fill="#A58BFC" opacity={0.9} />
          <Line x1="26" y1="68" x2="46" y2="68" stroke="#2F254A" strokeWidth="3" strokeLinecap="round" />
          <Line x1="86" y1="68" x2="106" y2="68" stroke="#2F254A" strokeWidth="3" strokeLinecap="round" />
        </Svg>
      );

    case 'teams':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 98" fill="none">
          <Path d="M28 24 L46 24 L46 49 C46 61 37 68 37 68 C37 68 28 61 28 49 Z" fill="#1A152B" />
          <Path d="M86 24 L104 24 L104 49 C104 61 95 68 95 68 C95 68 86 61 86 49 Z" fill="#1A152B" />
          <Path d="M44 12 L88 12 L88 49 C88 67 66 80 66 83 C66 80 44 67 44 49 Z" fill="#221A39" />
          <Path d="M52 24 L80 24 L80 46 C80 58 66 67 66 69 C66 67 52 58 52 46 Z" fill="#2D224D" />
          <Circle cx="66" cy="44" r="10" fill="#7650F6" />
          <Line x1="66" y1="39.5" x2="66" y2="48.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <Line x1="61.5" y1="44" x2="70.5" y2="44" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </Svg>
      );

    case 'competitions':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 98" fill="none">
          <Rect x="22" y="18" width="88" height="62" rx="16" fill="#181426" />
          <Path d="M47 26 H85 V43 C85 55 77 63 66 63 C55 63 47 55 47 43 Z" fill="#2B2148" />
          <Path d="M47 31 H38 C36 31 35 33 35 35 V40 C35 45 40 49 47 49" stroke="#5C44A8" strokeWidth="3.5" strokeLinecap="round" />
          <Path d="M85 31 H94 C96 31 97 33 97 35 V40 C97 45 92 49 85 49" stroke="#5C44A8" strokeWidth="3.5" strokeLinecap="round" />
          <Rect x="62" y="61" width="8" height="10" fill="#5C44A8" />
          <Rect x="50" y="71" width="32" height="6" rx="3" fill="#7650F6" />
          <Circle cx="66" cy="41" r="6" fill="#A58BFC" />
        </Svg>
      );

    case 'streams':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 98" fill="none">
          <Rect x="16" y="14" width="100" height="68" rx="16" fill="#181426" />
          <Rect x="28" y="24" width="76" height="40" rx="10" fill="#231B38" />
          {/* Recolored Tabler broadcast arcs */}
          <G transform="translate(50, 29) scale(1.33)" stroke="#A58BFC" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <Path d="M18.364 19.364a9 9 0 1 0 -12.728 0" stroke="#4F3D82" />
            <Path d="M15.536 16.536a5 5 0 1 0 -7.072 0" stroke="#7952FC" />
            <Path d="M11 13a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" fill="#ECE9FA" stroke="#ECE9FA" />
          </G>
          <Line x1="42" y1="73" x2="90" y2="73" stroke="#2F254A" strokeWidth="3.5" strokeLinecap="round" />
        </Svg>
      );

    case 'search':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 98" fill="none">
          <Rect x="18" y="14" width="96" height="70" rx="16" fill="#181426" />
          <Rect x="28" y="24" width="52" height="8" rx="4" fill="#231B38" />
          <Rect x="28" y="64" width="36" height="6" rx="3" fill="#2F254A" />
          <Rect x="28" y="74" width="24" height="5" rx="2.5" fill="#231B38" />
          <Circle cx="76" cy="50" r="20" fill="#231B38" />
          {/* Recolored Tabler search-off vector */}
          <G transform="translate(61, 35) scale(1.25)" stroke="#A58BFC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <Path d="M5.039 5.062a7 7 0 0 0 9.91 9.89m1.584 -2.434a7 7 0 0 0 -9.038 -9.057" />
            <Path d="M3 3l18 18" stroke="#7952FC" />
          </G>
        </Svg>
      );

    case 'schedule':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 98" fill="none">
          <Rect x="20" y="14" width="92" height="70" rx="16" fill="#181426" />
          <Rect x="32" y="26" width="68" height="46" rx="10" fill="#231B38" />
          {/* Recolored Tabler soccer-field silhouette + ball badge */}
          <G transform="translate(46, 33) scale(1.65)" stroke="#3B2F61" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <Path d="M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />
            <Path d="M3 9h3v6h-3l0 -6" />
            <Path d="M18 9h3v6h-3l0 -6" />
            <Path d="M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10" />
            <Path d="M12 5l0 14" />
          </G>
          <Circle cx="92" cy="64" r="14" fill="#2E234E" />
          <G transform="translate(82, 54) scale(0.84)" stroke="#A58BFC" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <Path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
            <Path d="M12 7l4.76 3.45l-1.76 5.55h-6l-1.76 -5.55l4.76 -3.45" />
          </G>
        </Svg>
      );

    case 'notifications':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 98" fill="none">
          <Rect x="22" y="14" width="88" height="70" rx="16" fill="#181426" />
          <Circle cx="66" cy="49" r="24" fill="#231B38" />
          {/* Recolored Tabler bell-off vector */}
          <G transform="translate(50, 33) scale(1.34)" stroke="#A58BFC" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <Path d="M9.346 5.353c.21 -.129 .428 -.246 .654 -.353a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3m-1 3h-13a4 4 0 0 0 2 -3v-3a6.996 6.996 0 0 1 1.273 -3.707" />
            <Path d="M9 17v1a3 3 0 0 0 6 0v-1" />
            <Path d="M3 3l18 18" stroke="#7952FC" />
          </G>
        </Svg>
      );

    case 'news':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 98" fill="none">
          <Rect x="20" y="16" width="92" height="66" rx="16" fill="#181426" />
          <Rect x="34" y="28" width="64" height="42" rx="8" fill="#231B38" />
          {/* Recolored Tabler newspaper vector */}
          <G transform="translate(44, 36) scale(1.1)" stroke="#A58BFC" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <Path d="M16 6h3a1 1 0 0 1 1 1v11a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-15a1 1 0 0 1 1 -1h11z" />
            <Path d="M8 8h4" stroke="#7952FC" />
            <Path d="M8 12h4" />
            <Path d="M8 16h4" />
            <Path d="M16 8h.01" stroke="#7952FC" />
            <Path d="M16 12h.01" />
            <Path d="M16 16h.01" />
          </G>
          <Line x1="44" y1="78" x2="88" y2="78" stroke="#2F254A" strokeWidth="3.5" strokeLinecap="round" />
        </Svg>
      );

    case 'offline':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 98" fill="none">
          <Rect x="20" y="14" width="92" height="70" rx="16" fill="#181426" />
          <Circle cx="66" cy="49" r="24" fill="#231B38" />
          {/* Recolored Tabler wifi-off vector */}
          <G transform="translate(50, 33) scale(1.34)" stroke="#A58BFC" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12 18l.01 0" />
            <Path d="M9.172 15.172a4 4 0 0 1 5.656 0" />
            <Path d="M6.343 12.343a7.963 7.963 0 0 1 3.864 -2.14m4.163 .155a7.965 7.965 0 0 1 3.287 2" />
            <Path d="M3.515 9.515a12 12 0 0 1 3.544 -2.455m3.101 -.92a12 12 0 0 1 10.325 3.374" />
            <Path d="M3 3l18 18" stroke="#7952FC" />
          </G>
        </Svg>
      );
  }
};

export default EmptyStateIllustration;
