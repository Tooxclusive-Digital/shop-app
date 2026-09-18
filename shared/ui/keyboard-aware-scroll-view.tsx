import type { ComponentProps } from "react";
import { KeyboardAwareScrollView as Base } from "react-native-keyboard-controller";

/**
 * The app's scrolling container for any screen holding an input.
 *
 * Wraps the library's component for one reason: `bottomOffset` defaults
 * to 0, which scrolls the focused field so its bottom edge sits flush
 * against the top of the keyboard. It is technically visible and reads
 * as covered — there is no gap, and on a field with a placeholder the
 * text appears to run into the keys.
 *
 * 24 is roughly a field's own vertical padding, enough that the input
 * looks deliberately clear of the keyboard rather than touching it.
 * Any screen needing more (a sticky footer below the scroll, say) can
 * still pass its own.
 */
export function KeyboardAwareScrollView(
  props: ComponentProps<typeof Base>,
) {
  return <Base bottomOffset={24} {...props} />;
}
