import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Colors } from "@/shared/constants/colors";
import { format, parseISO } from "date-fns";
import type { SubscriptionInvoice } from "../types/subscriptions.types";
import { useDownloadInvoicePdf } from "../hooks/use-download-invoice";
import { arrayBufferToBase64 } from "@/shared/utils/array-buffer-to-base64";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type HistoryRow = {
  id: string;
  description: string;
  amount: number;
  status: string;
  date: string;
};

function buildHistory(invoices: SubscriptionInvoice[]): HistoryRow[] {
  return invoices
    .filter((i) => i.type === "subscription")
    .map((i) => ({
      id: i.id,
      description: "Subscription payment",
      amount: i.amountNGN,
      status: i.status,
      date: i.paidAt ?? i.createdAt,
    }))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);
}

type Props = {
  invoices: SubscriptionInvoice[];
};

export function BillingHistoryMobile({ invoices }: Props) {
  const rows = buildHistory(invoices);
  const downloadInvoice = useDownloadInvoicePdf();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  if (rows.length === 0) return null;

  const handleDownload = async (invoiceId: string) => {
    setDownloadingId(invoiceId);
    try {
      const { data, fileName } = await downloadInvoice.mutateAsync(invoiceId);
      const fileUri = FileSystem.documentDirectory + fileName;
      await FileSystem.writeAsStringAsync(fileUri, arrayBufferToBase64(data), {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: "application/pdf",
          dialogTitle: fileName,
        });
      } else {
        Alert.alert("Saved", `Invoice saved to ${fileUri}`);
      }
    } catch (e: any) {
      Alert.alert(
        "Could not download invoice",
        getApiErrorMessage(e) ?? "Something went wrong — please try again.",
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <View style={styles.historyCard}>
      {rows.map((item, idx) => (
        <View key={item.id}>
          <View style={styles.historyRow}>
            <View style={styles.historyIcon}>
              <Feather name="credit-card" size={14} color={Colors.placeholder} />
            </View>
            <View style={styles.historyInfo}>
              <Text style={styles.historyDesc}>{item.description}</Text>
              <Text style={styles.historyDate}>
                {format(parseISO(item.date), "MMM d, yyyy")}
              </Text>
            </View>
            <View style={styles.historyRight}>
              <Text style={styles.historyAmount}>
                ₦{item.amount.toLocaleString()}
              </Text>
              <View style={styles.historyStatus}>
                <Text
                  style={[
                    styles.historyStatusText,
                    {
                      color:
                        item.status === "paid" ? Colors.paidText : Colors.error,
                    },
                  ]}
                >
                  {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                </Text>
              </View>
            </View>
            <Pressable
              style={styles.downloadBtn}
              onPress={() => handleDownload(item.id)}
              disabled={downloadingId === item.id}
              hitSlop={8}
            >
              <Feather
                name="download"
                size={16}
                color={
                  downloadingId === item.id
                    ? Colors.placeholder
                    : Colors.primary
                }
              />
            </Pressable>
          </View>
          {idx < rows.length - 1 && <View style={styles.historySep} />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  historyCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    overflow: "hidden",
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  historyIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.muted,
  },
  historyInfo: { flex: 1 },
  historyDesc: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  historyDate: { fontSize: 11, color: Colors.placeholder, marginTop: 2 },
  historyRight: { alignItems: "flex-end", gap: 4 },
  historyAmount: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  historyStatus: { paddingHorizontal: 6, paddingVertical: 2 },
  historyStatusText: { fontSize: 10, fontWeight: "600" },
  downloadBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  historySep: { height: 1, backgroundColor: Colors.borderFaint },
});
