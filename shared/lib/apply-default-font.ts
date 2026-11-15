import { Platform, Text, TextInput } from "react-native";
import { Fonts } from "@/shared/constants/fonts";

/**
 * Makes Plus Jakarta Sans the app-wide default for every <Text>/<TextInput>.
 *
 * React Native doesn't inherit fontFamily the way CSS does — each Text needs
 * it set explicitly. Only ~14 of ~187 files that style text were doing so, so
 * most of the app was silently falling back to the system font (San Francisco
 * / Roboto). Patching the render here fixes all of them at once instead of
 * editing every StyleSheet.
 *
 * Weight matters: the font ships as a separate file per weight, so a bare
 * `fontFamily: regular` plus `fontWeight: "600"` would render faux-bold
 * regular rather than the real SemiBold. We map the weight onto the matching
 * family and then drop fontWeight so the platform doesn't double-apply it.
 */
const FAMILY_BY_WEIGHT: Record<string, string> = {
  "100": Fonts.regular,
  "200": Fonts.regular,
  "300": Fonts.regular,
  "400": Fonts.regular,
  normal: Fonts.regular,
  "500": Fonts.medium,
  "600": Fonts.semiBold,
  "700": Fonts.bold,
  bold: Fonts.bold,
  "800": Fonts.extraBold,
  "900": Fonts.extraBold,
};

function resolveFontStyle(style: unknown) {
  // Flatten is avoided on purpose: style can be an array/registered ID, and we
  // only need to read fontWeight/fontFamily off the merged result.
  const flat = Array.isArray(style)
    ? Object.assign({}, ...style.flat(Infinity).filter(Boolean))
    : ((style as Record<string, unknown>) ?? {});

  // An explicit fontFamily wins — some screens already opt into a specific
  // face, and monospace/icon fonts must not be overridden.
  if (flat.fontFamily) return null;

  const weight = flat.fontWeight != null ? String(flat.fontWeight) : "400";
  return {
    fontFamily: FAMILY_BY_WEIGHT[weight] ?? Fonts.regular,
    // Cleared because the weight now lives in the family itself.
    fontWeight: undefined,
  };
}

export function applyDefaultFont() {
  patch(Text);
  patch(TextInput);
}

function patch(Component: typeof Text | typeof TextInput) {
  const anyComponent = Component as unknown as {
    render?: (...args: unknown[]) => { props?: { style?: unknown } } | null;
  };
  const original = anyComponent.render;
  if (typeof original !== "function") return;

  // On the web (the public demo), Text renders straight to a DOM element,
  // whose style must be a single object: the array below crashed every
  // screen with a nested <Text> ("Failed to set an indexed property [0] on
  // CSSStyleDeclaration"). So the font goes in with the props there,
  // before react-native-web resolves the style.
  if (Platform.OS === "web") {
    anyComponent.render = function render(...args: unknown[]) {
      const [props, ...rest] = args as [{ style?: unknown } | undefined];
      const applied = resolveFontStyle(props?.style);
      if (!applied) return original.apply(this, args);
      return original.apply(this, [
        { ...props, style: [props?.style, applied] },
        ...rest,
      ]);
    };
    return;
  }

  anyComponent.render = function render(...args: unknown[]) {
    const element = original.apply(this, args);
    if (!element?.props) return element;

    const applied = resolveFontStyle(element.props.style);
    if (!applied) return element;

    return {
      ...element,
      props: {
        ...element.props,
        // `applied` goes last so it wins: the screen's own fontWeight must be
        // cleared, otherwise the platform synthesises bold on top of an
        // already-bold face.
        style: [element.props.style, applied],
      },
    } as typeof element;
  };
}
