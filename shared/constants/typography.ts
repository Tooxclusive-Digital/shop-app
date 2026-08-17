// Named font-size scale — introduced to replace ~1,275 individual inline
// fontSize values scattered across screens (no shared scale existed
// before this). Sizes below mirror the actual distribution already in
// use app-wide, so adopting this scale doesn't itself change how any
// screen looks; it just gives every future change (e.g. "bump body text
// by 1px", accessibility scaling) a single place to happen instead of a
// thousand-site find-and-replace.
//
// Migrate screens opportunistically — swap a screen's local fontSize
// numbers for the closest FontSize.* value when touching that file for
// other reasons, rather than a big-bang rewrite.
export const FontSize = {
  xs: 11, // meta text, timestamps, tiny badges
  sm: 13, // secondary/supporting text, dense list rows
  base: 14, // default body/paragraph text
  md: 15, // slightly emphasized body text
  lg: 17, // section headers, prominent labels
  xl: 20, // screen/card titles
  "2xl": 24, // large headline numbers, hero text
} as const;

export type FontSizeKey = keyof typeof FontSize;
