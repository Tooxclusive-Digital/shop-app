import { View, Text, StyleSheet } from "react-native";
import type { FC } from "react";
import type { SvgProps } from "react-native-svg";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Button } from "./button";
import { Colors } from "../constants/colors";
import { Fonts } from "../constants/fonts";

type Action =
  | { label: string; href: string; onPress?: never }
  | { label: string; onPress: () => void; href?: never };

type EmptyStateProps = {
  title: string;
  description?: string;
  /** An Open Doodles SVG component (see assets/illustrations) shown instead of an icon. */
  illustration?: FC<SvgProps>;
  /** Fallback icon when no illustration is set. */
  icon?: keyof typeof Feather.glyphMap;
  primaryAction?: Action;
  secondaryAction?: Action;
};

export function EmptyState({
  title,
  description,
  illustration: Illustration,
  icon,
  primaryAction,
  secondaryAction,
}: EmptyStateProps) {
  return (
    <View style={styles.wrapper}>
      {Illustration ? (
        <View style={styles.illustrationWrap}>
          <Illustration width="100%" height="100%" />
        </View>
      ) : (
        icon && (
          <View style={styles.iconCircle}>
            <Feather name={icon} size={40} color={Colors.foregroundMuted} />
          </View>
        )
      )}

      <Text style={styles.title}>{title}</Text>

      {description && <Text style={styles.description}>{description}</Text>}

      {(primaryAction || secondaryAction) && (
        <View style={styles.actions}>
          {primaryAction && <ActionButton action={primaryAction} />}
          {secondaryAction && (
            <ActionButton action={secondaryAction} variant="outline" />
          )}
        </View>
      )}
    </View>
  );
}

function ActionButton({
  action,
  variant = "primary",
}: {
  action: Action;
  variant?: "primary" | "outline";
}) {
  const router = useRouter();

  const onPress = () => {
    if ("href" in action && action.href) {
      router.push(action.href as any);
    } else if ("onPress" in action && action.onPress) {
      action.onPress();
    }
  };

  return (
    <Button variant={variant} onPress={onPress} fullWidth={false}>
      {action.label}
    </Button>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  illustrationWrap: {
    width: "80%",
    aspectRatio: 4 / 3,
    marginBottom: 20,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.foreground,
    textAlign: "center",
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.foregroundMuted,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 19,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
    marginTop: 20,
  },
});
