import { View, Text, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { Toggle } from "@/shared/ui/toggle";
import { SkeletonBox } from "@/shared/ui/skeleton";
import {
  useNotificationPreferences,
  useUpdateNotificationPreference,
} from "../hooks/use-notification-preferences";

/**
 * Your notifications, on Profile, as admin's card (#105): one row per
 * category with an Email and a Push switch. In-app notifications are
 * always on; this only decides email and push.
 */
export function NotificationPreferencesCard() {
  const { data: rows = [], isLoading } = useNotificationPreferences();
  const update = useUpdateNotificationPreference();

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
        <View style={styles.columns}>
          <Text style={styles.column}>Email</Text>
          <Text style={styles.column}>Push</Text>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <SkeletonBox height={14} width="60%" />
          <SkeletonBox height={14} width="45%" />
          <SkeletonBox height={14} width="55%" />
        </View>
      ) : (
        rows.map((row) => (
          <View key={row.category} style={styles.row}>
            <View style={styles.text}>
              <Text style={styles.label}>{row.label}</Text>
              <Text style={styles.description}>{row.description}</Text>
            </View>
            <View style={styles.columns}>
              <View style={styles.switchCell}>
                <Toggle
                  value={row.email}
                  onValueChange={(email) =>
                    update.mutate({ category: row.category, email })
                  }
                  accessibilityLabel={`Email for ${row.label}`}
                />
              </View>
              <View style={styles.switchCell}>
                <Toggle
                  value={row.push}
                  onValueChange={(push) =>
                    update.mutate({ category: row.category, push })
                  }
                  accessibilityLabel={`Push for ${row.label}`}
                />
              </View>
            </View>
          </View>
        ))
      )}

      {!isLoading && rows.length > 0 && (
        <Text style={styles.footnote}>
          Login codes, password resets and invitations always come by email.
          Billing emails still reach one owner if every owner turns them off.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  title: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  columns: { flexDirection: "row", gap: 4 },
  column: {
    width: 56,
    textAlign: "center",
    fontSize: 11,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  switchCell: { width: 56, alignItems: "center" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  text: { flex: 1, minWidth: 0, gap: 2 },
  label: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  description: { fontSize: 12, color: Colors.foregroundMuted },
  loading: { gap: 12, paddingVertical: 8 },
  footnote: {
    fontSize: 12,
    color: Colors.foregroundMuted,
    marginTop: 8,
    lineHeight: 17,
  },
});
