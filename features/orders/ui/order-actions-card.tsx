import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type Action = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  loading?: boolean;
};

type StatusAction = {
  label: string;
  onPress: () => void;
  destructive?: boolean;
};

type Props = {
  statusActions: StatusAction[];
};

export function OrderActionsCard({ statusActions }: Props) {
  if (!statusActions.length) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Actions</Text>

      {statusActions.length > 0 && (
        <>
          <View style={styles.divider} />
          <View style={styles.statusActions}>
            {statusActions.map((a) => (
              <Pressable
                key={a.label}
                style={[
                  styles.outlineBtn,
                  a.destructive && styles.destructiveBtn,
                ]}
                onPress={a.onPress}
              >
                <Text
                  style={[
                    styles.outlineBtnText,
                    a.destructive && styles.destructiveBtnText,
                  ]}
                >
                  {a.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 10,
  },
  title: { fontSize: 15, fontWeight: "700", color: Colors.foreground },
  actionButtons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  divider: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginVertical: 4,
  },
  statusActions: { gap: 8 },
  outlineBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    backgroundColor: Colors.muted,
  },
  outlineBtnText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  destructiveBtn: {
    borderColor: "#fecaca",
    backgroundColor: Colors.errorLight,
  },
  destructiveBtnText: { color: Colors.error },
});
