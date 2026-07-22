import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { formatMoneyNGN } from "@/shared/utils/format-naira";
import {
  PAYMENT_STATUS_CONFIG,
  PAYMENT_METHOD_LABEL,
} from "../constants/payment-status";
import { useGeneratePaymentReceiptPdf } from "../hooks/use-payments";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { Payment } from "../types/payment.type";
import * as Linking from "expo-linking";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  open: boolean;
  onClose: () => void;
  payment: Payment | null;
};

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export function PaymentDetailSheet({ open, onClose, payment }: Props) {
  const receiptPdf = useGeneratePaymentReceiptPdf();

  if (!payment) return null;

  const cfg = PAYMENT_STATUS_CONFIG[payment.status] ?? {
    label: payment.status,
    bg: "transparent",
    color: Colors.cancelledText,
  };

  const handleReceipt = async () => {
    try {
      const result = await receiptPdf.mutateAsync(payment.id);
      if (result.pdfUrl) await Linking.openURL(result.pdfUrl);
    } catch (e: any) {
      Alert.alert("Error", getApiErrorMessage(e) ?? "Could not generate receipt — please try again.");
    }
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Payment Details</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <View style={styles.body}>
          {/* Amount + status */}
          <View style={styles.amountRow}>
            <Text style={styles.amount}>
              {formatMoneyNGN(Number(payment.amountMinor ?? 0) / 100)}
            </Text>
            <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
              <Text style={[styles.badgeText, { color: cfg.color }]}>
                {cfg.label}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <InfoRow
            label="Method"
            value={PAYMENT_METHOD_LABEL[payment.method] ?? payment.method}
          />
          <View style={styles.divider} />
          <InfoRow label="Currency" value={payment.currency} />
          <View style={styles.divider} />
          <InfoRow
            label="Date"
            value={
              payment.createdAt
                ? new Date(payment.createdAt).toLocaleDateString()
                : "—"
            }
          />
          <View style={styles.divider} />
          <InfoRow label="Reference" value={payment.reference ?? "—"} />
          {payment.provider && (
            <>
              <View style={styles.divider} />
              <InfoRow label="Provider" value={payment.provider} />
            </>
          )}

          {/* Links */}
          {(payment.orderId || payment.invoiceId) && (
            <View style={styles.linksRow}>
              {payment.orderId && (
                <Pressable
                  style={styles.linkBtn}
                  onPress={() => {
                    onClose();
                    router.push(`/orders/${payment.orderId}` as any);
                  }}
                >
                  <Feather
                    name="file-text"
                    size={14}
                    color={Colors.primary}
                  />
                  <Text style={styles.linkBtnText}>View Order</Text>
                </Pressable>
              )}
              {payment.invoiceId && (
                <Pressable
                  style={styles.linkBtn}
                  onPress={() => {
                    onClose();
                    router.push(`/invoices/${payment.invoiceId}` as any);
                  }}
                >
                  <Feather
                    name="file-text"
                    size={14}
                    color={Colors.primary}
                  />
                  <Text style={styles.linkBtnText}>View Invoice</Text>
                </Pressable>
              )}
            </View>
          )}

          <Button
            onPress={handleReceipt}
            loading={receiptPdf.isPending}
            variant="outline"
            style={styles.receiptBtn}
          >
            Print Receipt
          </Button>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  body: { padding: 16, gap: 0 },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
  },
  amount: { fontSize: 24, fontWeight: "700", color: Colors.foreground },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: "600" },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  infoLabel: { fontSize: 13, color: Colors.placeholder },
  infoValue: { fontSize: 13, fontWeight: "500", color: Colors.foreground },
  linksRow: { flexDirection: "row", gap: 10, paddingVertical: 12 },
  linkBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  linkBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  receiptBtn: { marginTop: 8, marginBottom: 32, width: "100%" },
});
