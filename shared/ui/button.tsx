import {
  Pressable,
  Text,
  ActivityIndicator,
  StyleSheet,
  PressableProps,
} from "react-native";
import { Fonts } from "@/shared/constants/fonts";
import { Colors } from "../constants/colors";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = PressableProps & {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = true,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const variantStyle = {
    primary: styles.primary,
    secondary: styles.secondary,
    outline: styles.outline,
    ghost: styles.ghost,
    destructive: styles.destructive,
  }[variant];

  const sizeStyle = {
    sm: styles.sm,
    md: styles.md,
    lg: styles.lg,
  }[size];

  const variantTextStyle = {
    primary: styles.primaryText,
    secondary: styles.secondaryText,
    outline: styles.outlineText,
    ghost: styles.ghostText,
    destructive: styles.destructiveText,
  }[variant];

  const sizeTextStyle = {
    sm: styles.smText,
    md: styles.mdText,
    lg: styles.lgText,
  }[size];

  return (
    <Pressable
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        variantStyle,
        sizeStyle,
        fullWidth && styles.fullWidth,
        pressed && styles.pressed,
        (disabled || loading) && styles.disabled,
        style as any,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "primary" ? Colors.card : Colors.primary}
        />
      ) : (
        <Text style={[styles.text, variantTextStyle, sizeTextStyle]}>
          {children}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  fullWidth: { width: "100%" },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.5 },

  primary: { backgroundColor: Colors.primary },
  secondary: { backgroundColor: Colors.muted },
  outline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  ghost: { backgroundColor: "transparent" },
  destructive: { backgroundColor: Colors.error },

  primaryText: { color: Colors.card },
  secondaryText: { color: Colors.foreground },
  outlineText: { color: Colors.foreground },
  ghostText: { color: Colors.primary },
  destructiveText: { color: Colors.card },

  sm: { height: 36, paddingHorizontal: 12 },
  md: { height: 48, paddingHorizontal: 16 },
  lg: { height: 56, paddingHorizontal: 20 },

  text: {
    fontFamily: Fonts.semiBold,
    fontWeight: "600",
  },

  smText: { fontSize: 13 },
  mdText: { fontSize: 15 },
  lgText: { fontSize: 17 },
});
