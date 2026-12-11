import Colors from '../../theme/colors';

/**
 * 10-foot type scale — roughly 1.4x mobile, tuned for couch-distance legibility on a 1080p+ TV.
 */
export const TVType = {
  display: 44,
  title: 28,
  sectionTitle: 20,
  body: 20,
  bodySmall: 17,
  caption: 15,
  micro: 13,
};

/** Overscan-safe margin — content should never sit closer than this to the TV frame edge. */
export const TV_SAFE_MARGIN = 48;

export const TVFocus = {
  borderColor: Colors.categoryPremierLeague,
  borderWidth: 3,
  glowColor: 'rgba(121, 82, 252, 0.35)',
  scale: 1.045,
};

export const TVGlass = {
  background: 'rgba(16, 13, 26, 0.68)',
  border: 'rgba(255, 255, 255, 0.16)',
  activeBackground: Colors.categoryPremierLeague,
};

export default TVType;
