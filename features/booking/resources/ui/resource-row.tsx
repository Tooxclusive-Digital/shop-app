import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Colors } from "@/shared/constants/colors";
import type { BookingResource } from "../types/resource.type";

type Props = {
  resource: BookingResource;
  onPress: () => void;
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

export function ResourceRow({ resource, onPress }: Props) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      {resource.avatarUrl ? (
        <Image
          source={{ uri: resource.avatarUrl }}
          style={styles.avatar}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarInitials}>{initials(resource.name)}</Text>
        </View>
      )}

      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>
            {resource.name}
          </Text>
        </View>

        {!!resource.role && (
          <Text style={styles.role} numberOfLines={1}>
            {resource.role}
          </Text>
        )}

        {!resource.isActive && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Inactive</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  pressed: { backgroundColor: Colors.muted },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.muted,
    flexShrink: 0,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatarInitials: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  info: { flex: 1, gap: 3 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  name: { flex: 1, fontSize: 14, fontWeight: "500", color: Colors.foreground },
  role: { fontSize: 12, color: Colors.foregroundMuted },
  badge: {
    alignSelf: "flex-start",
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Colors.muted,
  },
  badgeText: { fontSize: 11, fontWeight: "600", color: Colors.foregroundMuted },
});
