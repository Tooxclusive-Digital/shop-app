import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type InfoRowProps = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  value: string;
};

function InfoRow({ icon, label, value }: InfoRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={16} color={Colors.placeholder} />
      </View>
      <View style={styles.content}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    </View>
  );
}

type Props = {
  fullName: string;
  email: string;
  role: string;
  lastLogin?: string | null;
};

export function ProfileInfoList({ fullName, email, role, lastLogin }: Props) {
  const rows: InfoRowProps[] = [
    { icon: "person-outline", label: "Full name", value: fullName },
    { icon: "mail-outline", label: "Email", value: email || "—" },
    {
      icon: "shield-checkmark-outline",
      label: "Role",
      value: role || "Member",
    },
    ...(lastLogin
      ? [
          {
            icon: "time-outline" as const,
            label: "Last login",
            value: new Date(lastLogin).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
          },
        ]
      : []),
  ];

  return (
    <View style={styles.list}>
      {rows.map((row, i) => (
        <View key={row.label}>
          <InfoRow {...row} />
          {i < rows.length - 1 && <View style={styles.divider} />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { flex: 1, gap: 2 },
  label: { fontSize: 11, color: Colors.placeholder, fontWeight: "500" },
  value: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  divider: { height: 1, backgroundColor: Colors.borderFaint, marginLeft: 44 },
});
