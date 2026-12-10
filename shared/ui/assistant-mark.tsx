import { useEffect, useId, useState } from "react";
import { Animated, Easing } from "react-native";
import Svg, {
  Circle,
  Defs,
  Path,
  RadialGradient,
  Stop,
} from "react-native-svg";

/**
 * The AI Assistant's mark, as on the admin website
 * (admin/src/features/assistant/ui/assistant-mark.tsx): a four-point star
 * cut like a jewel in SalesCenta blues, lit from the top left, with a
 * small orb beside it. Used everywhere the AI works in the app: the
 * assistant's button and screen, and "Generate with AI".
 *
 * While the assistant is working (`thinking`), the mark breathes, a
 * gentle pulse in place of a spinner. Drawn on a 100-unit grid.
 */
const FACETS: { d: string; fill: string }[] = [
  { d: "M50 50L18.02 50L38.98 38.98Z", fill: "#b9e0ff" }, // left, upper
  { d: "M50 50L50 9L38.98 38.98Z", fill: "#7cc0ff" }, // top, left
  { d: "M50 50L50 9L61.02 38.98Z", fill: "#3f93ea" }, // top, right
  { d: "M50 50L81.98 50L61.02 38.98Z", fill: "#2f86e0" }, // right, upper
  { d: "M50 50L18.02 50L38.98 61.02Z", fill: "#1d6cc9" }, // left, lower
  { d: "M50 50L50 91L38.98 61.02Z", fill: "#145fba" }, // bottom, left
  { d: "M50 50L81.98 50L61.02 61.02Z", fill: "#0b4a9a" }, // right, lower
  { d: "M50 50L50 91L61.02 61.02Z", fill: "#073a7d" }, // bottom, right
];
const OUTLINE =
  "M50 9L61.02 38.98L81.98 50L61.02 61.02L50 91L38.98 61.02L18.02 50L38.98 38.98Z";
// The bright point where the ridges meet.
const SPARK =
  "M50 39.5L51.84 48.16L60.5 50L51.84 51.84L50 60.5L48.16 51.84L39.5 50L48.16 48.16Z";

export function AssistantMark({
  size = 20,
  thinking = false,
}: {
  /** Rendered size in points (square). */
  size?: number;
  /** The assistant is working: the mark breathes. */
  thinking?: boolean;
}) {
  // useId can hold characters that break url(#…) references.
  const id = `am${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  // One value for the component's life, made once (not a ref read in
  // render, which the React compiler rules forbid).
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!thinking) {
      opacity.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [thinking, opacity]);

  return (
    <Animated.View
      style={{ width: size, height: size, opacity }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`${id}-orb`} cx="0.35" cy="0.3" r="0.75">
            <Stop offset="0" stopColor="#d9f0ff" />
            <Stop offset="0.45" stopColor="#5aa9ff" />
            <Stop offset="1" stopColor="#0b4a9a" />
          </RadialGradient>
        </Defs>
        {FACETS.map((facet) => (
          <Path key={facet.d} d={facet.d} fill={facet.fill} />
        ))}
        {size >= 40 && (
          <Path
            d={OUTLINE}
            fill="none"
            stroke="#fff"
            strokeOpacity={0.35}
            strokeWidth={0.6}
            strokeLinejoin="round"
          />
        )}
        <Path d={SPARK} fill="#fff" opacity={size >= 40 ? 0.95 : 0.85} />
        <Circle cx="81.98" cy="18.02" r="6.97" fill={`url(#${id}-orb)`} />
      </Svg>
    </Animated.View>
  );
}
