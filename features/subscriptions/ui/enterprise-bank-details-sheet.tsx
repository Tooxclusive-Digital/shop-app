import { View, Text, Pressable, StyleSheet } from "react-native";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Feather } from "@expo/vector-icons";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { ENTERPRISE_BANK_DETAILS } from "../config/plan-features.map";

type Props = {
  open: boolean;
  onClose: () => void;
  companyName?: string;
};

export function EnterpriseBankDetailsSheet({ open, onClose, companyName }: Props) {
  const rows: [string, string][] = [
    ["Bank", ENTERPRISE_BANK_DETAILS.bank],
    ["Branch", ENTERPRISE_BANK_DETAILS.branch],
    ["Account Name", ENTERPRISE_BANK_DETAILS.accountName],
    ["Account No", ENTERPRISE_BANK_DETAILS.accountNumber],
    ["TIN", ENTERPRISE_BANK_DETAILS.tin],
  ];

  return (
    <SheetModal visible={open} onClose={onClose}>
      <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>Complete Enterprise Payment</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Feather name="x" size={22} color={Colors.foregroundMuted} />
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardLabel}>Pay by bank transfer</Text>
            {rows.map(([label, value]) => (
              <View key={label} style={styles.row}>
                <Text style={styles.rowLabel}>{label}</Text>
                <Text style={styles.rowValue}>{value}</Text>
              </View>
            ))}
            <Text style={styles.note}>
              Use {companyName ? `"${companyName}"` : "your company name"} as
              the payment narration, then email your receipt to
              billing@salescenta.com to confirm.
            </Text>
          </View>

          <Button onPress={onClose}>Close</Button>
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  card: {
    backgroundColor: "#f0fdf4",
    borderWidth: 1,
    borderColor: "#bbf7d0",
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#15803d",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  rowLabel: { fontSize: 13, color: Colors.foregroundMuted, flexShrink: 0 },
  rowValue: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    flexShrink: 1,
    textAlign: "right",
  },
  note: {
    fontSize: 12,
    color: "#166534",
    lineHeight: 18,
    marginTop: 8,
  },
});
