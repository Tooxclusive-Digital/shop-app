import { View, Text, StyleSheet } from "react-native";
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
  /** Names what is missing. Illustrations used to sit here instead — the
   * Open Doodles set was decorative rather than informative, and at
   * thirty-three screens it said less about each one than an icon does. */
  icon?: keyof typeof Feather.glyphMap;
  primaryAction?: Action;
  secondaryAction?: Action;
};

export function EmptyState({
  title,
  description,
  icon,
  primaryAction,
  secondaryAction,
}: EmptyStateProps) {
  return (
    <View style={styles.wrapper}>
      {!!icon && (
        <View style={styles.iconCircle}>
          <Feather name={icon} size={40} color={Colors.foregroundMuted} />
        </View>
      )}

      <Text style={styles.title}>{title}</Text>

      {!!description && <Text style={styles.description}>{description}</Text>}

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
