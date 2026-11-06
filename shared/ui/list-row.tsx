import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type Props = {
  title: string;
  subtitle?: string;
  /** Feather icon, muted, on the left. */
  icon?: React.ComponentProps<typeof Feather>["name"];
  /** A figure on the right (a count, an amount), tabular. */
  value?: string;
  /** Anything else on the right, before the chevron. */
  accessory?: React.ReactNode;
  onPress?: () => void;
  /** Chevron when the row opens something; on by default with onPress. */
  chevron?: boolean;
  /** Drops the hairline under the last row of a group. */
  last?: boolean;
  destructive?: boolean;
  disabled?: boolean;
};

/**
 * One row of a flat list: hairline-separated, no card around it. Used for
 * Home's "Needs you", tap-to-edit details and menus (redesign,
 * 2026-11-06). Rows carry no horizontal padding; the page provides it.
 */
export function ListRow({
  title,
  subtitle,
  icon,
  value,
  accessory,
  onPress,
  chevron = !!onPress,
  last,
  destructive,
  disabled,
}: Props) {
  const body = (
    <>
      {icon ? (
        <Feather
          name={icon}
          size={20}
          color={destructive ? Colors.error : Colors.foregroundMuted}
        />
      ) : null}
      <View style={styles.text}>
        <Text
          style={[
            styles.title,
            destructive && styles.destructive,
            disabled && styles.disabled,
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text style={styles.value} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {accessory}
      {chevron && !disabled ? (
        <Feather name="chevron-right" size={18} color={Colors.placeholder} />
      ) : null}
    </>
  );

  const rowStyle = [
    styles.row,
    subtitle ? styles.rowTall : null,
    !last && styles.divider,
  ];

  if (!onPress) return <View style={rowStyle}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [...rowStyle, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 50,
    paddingVertical: 8,
  },
  rowTall: { minHeight: 58 },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pressed: { opacity: 0.6 },
  text: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontSize: 15, fontWeight: "500", color: Colors.foreground },
  subtitle: { fontSize: 13, color: Colors.foregroundMuted },
  value: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  destructive: { color: Colors.error },
  disabled: { color: Colors.placeholder },
});
