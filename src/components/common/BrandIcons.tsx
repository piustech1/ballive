import React from 'react';
import Svg, { Path, Rect, Circle } from 'react-native-svg';

export const WhatsAppOfficialIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 22,
  color = '#25D366',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.885-9.89 9.885m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 00-3.48-8.413z"
      fill={color}
    />
  </Svg>
);

export const TikTokOfficialIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19.589 6.686a4.793 4.793 0 01-3.77-4.245V2h-3.445v13.672a2.896 2.896 0 01-2.89 2.896 2.896 2.896 0 01-2.896-2.896 2.896 2.896 0 012.896-2.896c.31 0 .607.054.884.148V9.412a6.37 6.37 0 00-.884-.061C5.972 9.351 3.2 12.123 3.2 15.635 3.2 19.146 5.972 22 9.484 22c3.511 0 6.347-2.854 6.347-6.365V8.587a8.214 8.214 0 005.158 1.83V6.972a4.78 4.78 0 01-1.4-.286z"
      fill={color}
    />
  </Svg>
);

/**
 * Modern flat dual-tone solid vector icons for Profile Settings Rows (zero wireframe outlines)
 */
export const ProfileTeamsFilledIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = '#A58BFC',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2.25L4.5 5.4V11.3C4.5 16.32 7.7 20.88 12 22.25C16.3 20.88 19.5 16.32 19.5 11.3V5.4L12 2.25Z"
      fill={color}
      opacity={0.92}
    />
    <Path
      d="M12 6.8L13.38 9.6L16.47 10.05L14.23 12.23L14.76 15.3L12 13.85L9.24 15.3L9.77 12.23L7.53 10.05L10.62 9.6L12 6.8Z"
      fill="#1A152B"
    />
  </Svg>
);

export const ProfileCompetitionsFilledIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = '#F8BE38',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M7 4C7 3.17 7.67 2.5 8.5 2.5H15.5C16.33 2.5 17 3.17 17 4V9.5C17 12.26 14.76 14.5 12 14.5C9.24 14.5 7 12.26 7 9.5V4Z"
      fill={color}
    />
    <Path
      d="M6.2 4.5H4.2C3.54 4.5 3 5.04 3 5.7V7.4C3 9.35 4.42 10.97 6.28 11.27C6.1 10.7 6 10.1 6 9.48V4.5H6.2ZM17.8 4.5H19.8C20.46 4.5 21 5.04 21 5.7V7.4C21 9.35 19.58 10.97 17.72 11.27C17.9 10.7 18 10.1 18 9.48V4.5H17.8Z"
      fill={color}
      opacity={0.62}
    />
    <Rect x="10.7" y="14.2" width="2.6" height="3.6" fill={color} opacity={0.78} />
    <Rect x="7.5" y="18.2" width="9" height="2.8" rx="1.4" fill={color} />
  </Svg>
);

export const ProfileRemindersFilledIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = '#EF4444',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="4.5" width="18" height="16.5" rx="4" fill={color} opacity={0.28} />
    <Path
      d="M3 8.5C3 6.29 4.79 4.5 7 4.5H17C19.21 4.5 21 6.29 21 8.5V10H3V8.5Z"
      fill={color}
    />
    <Rect x="7" y="2" width="2.4" height="4.2" rx="1.2" fill={color} />
    <Rect x="14.6" y="2" width="2.4" height="4.2" rx="1.2" fill={color} />
    <Path
      d="M8.5 15.2L10.9 17.6L15.8 12.7"
      fill="none"
      stroke={color}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ProfileNotificationsFilledIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = '#38BDF8',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2.5C11.17 2.5 10.5 3.17 10.5 4V4.45C7.6 5.12 5.5 7.72 5.5 10.8V14.8L3.9 16.95C3.52 17.46 3.88 18.2 4.52 18.2H19.48C20.12 18.2 20.48 17.46 20.1 16.95L18.5 14.8V10.8C18.5 7.72 16.4 5.12 13.5 4.45V4C13.5 3.17 12.83 2.5 12 2.5Z"
      fill={color}
    />
    <Path
      d="M9.4 19.3C9.8 20.58 10.82 21.5 12 21.5C13.18 21.5 14.2 20.58 14.6 19.3H9.4Z"
      fill={color}
      opacity={0.7}
    />
    <Circle cx="18.2" cy="5.6" r="2.6" fill="#FFFFFF" />
  </Svg>
);

export const BalliveBrandMark: React.FC<{ size?: number; primaryColor?: string }> = ({
  size = 48,
  primaryColor = '#7952FC',
}) => (
  <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    {/* Solid modern shield container */}
    <Rect width="48" height="48" rx="14" fill={primaryColor} />
    {/* Geometric modern football stadium / pitch lines */}
    <Rect x="10" y="8" width="28" height="32" rx="4" stroke="#FFFFFF" strokeWidth="2.4" fill="none" opacity={0.9} />
    {/* Center pitch line */}
    <Path d="M10 24H38" stroke="#FFFFFF" strokeWidth="2" opacity={0.7} />
    {/* Center circle */}
    <Circle cx="24" cy="24" r="5" stroke="#FFFFFF" strokeWidth="2" opacity={0.85} />
    {/* Penalty areas */}
    <Path d="M18 8V14H30V8" stroke="#FFFFFF" strokeWidth="1.8" opacity={0.7} />
    <Path d="M18 40V34H30V40" stroke="#FFFFFF" strokeWidth="1.8" opacity={0.7} />
  </Svg>
);
