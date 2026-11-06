/**
 * Space to leave under a tab screen's content. The bar used to float over
 * the screen, so content padded itself by the bar's whole height; since
 * the redesign (2026-11-06) the bar sits in the page flow under the
 * content, and only a small gap is left.
 */
export function useTabBarHeight() {
  return 16;
}
