import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useGetInvoiceWithLines,
  useIssueInvoice,
  useGenerateInvoicePdf,
} from "../hooks/use-invoices";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { formatMoneyNGN } from "@/shared/utils/format-naira";
import { minorToMajor } from "../utils/invoice.utils";
import { INVOICE_STATUS_CONFIG } from "../constants/invoice-status";
import { Colors } from "@/shared/constants/colors";
import { InvoiceLinesCard } from "./invoice-lines-card";
import { RecordPaymentSheet } from "./record-payment-sheet";
import * as Linking from "expo-linking";
import { FormattedDate } from "@/shared/utils/format-date";
import { useGetTaxes } from "../hooks/use-taxes";
import {
  SkeletonBox,
  SkeletonDetailCard,
  SkeletonList,
  SkeletonListRow,
} from "@/shared/ui/skeleton";

function StatusBadge({ status }: { status: string }) {
  const cfg = INVOICE_STATUS_CONFIG[status] ?? {
    label: status,
    bg: Colors.cancelledBg,
    color: Colors.cancelledText,
  };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, bold && styles.summaryValueBold]}>
        {value}
      </Text>
    </View>
  );
}

export function InvoiceDetailScreen({ invoiceId }: { invoiceId: string }) {
  const { activeStoreId } = useStoreScope();
  const { data, isLoading, refetch } = useGetInvoiceWithLines(invoiceId);
  const issueMut = useIssueInvoice();
  const genPdf = useGenerateInvoicePdf();
  const { data: taxes = [] } = useGetTaxes({
    active: true,
    storeId: activeStoreId,
  });

  const [paymentOpen, setPaymentOpen] = useState(false);

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  if (isLoading) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: Colors.background }}
        edges={["top"]}
      >
        <View style={styles.header}>
          <View style={styles.backBtn} />
          <View style={styles.headerCenter}>
            <SkeletonBox height={18} width={140} borderRadius={6} />
            <SkeletonBox height={22} width={64} borderRadius={6} />
          </View>
        </View>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Invoice details card */}
          <SkeletonDetailCard rows={4} />

          {/* Lines card */}
          <View style={styles.card}>
            <SkeletonBox height={15} width="35%" style={{ marginBottom: 8 }} />
            <SkeletonList
              count={4}
              RowComponent={() => <SkeletonListRow lines={2} />}
            />
            <View
              style={{
                height: 1,
                backgroundColor: Colors.borderFaint,
                marginVertical: 8,
              }}
            />
            <SkeletonBox
              height={13}
              width="50%"
              style={{ alignSelf: "flex-end" }}
            />
            <SkeletonBox
              height={13}
              width="40%"
              style={{ alignSelf: "flex-end", marginTop: 6 }}
            />
            <SkeletonBox
              height={16}
              width="45%"
              style={{ alignSelf: "flex-end", marginTop: 6 }}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!data) {
    return (
      <View style={styles.loadingBox}>
        <Text style={styles.errorText}>Invoice not found.</Text>
      </View>
    );
  }

  const inv = data.invoice;
  const lines = data.lines ?? [];
  const isDraft = inv.status === "draft";
  const isVoid = inv.status === "void";
  const hasBalance = inv.balanceMinor > 0;

  const handleIssue = () => {
    Alert.alert(
      "Issue invoice?",
      "Once issued, the invoice cannot be edited.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Issue",
          onPress: async () => {
            try {
              await issueMut.mutateAsync({ invoiceId, input: {} });
            } catch (e: any) {
              Alert.alert("Error", e.message);
            }
          },
        },
      ],
    );
  };

  const handleDownloadPdf = async () => {
    try {
      const result = await genPdf.mutateAsync({
        invoiceId,
        storeId: activeStoreId ?? undefined,
      });
      if (result.pdfUrl) {
        await Linking.openURL(result.pdfUrl);
      }
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "Failed to generate PDF");
    }
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: Colors.background }}
      edges={["top"]}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={22} color={Colors.foreground} />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>
              {inv.number ? `Invoice ${inv.number}` : "Draft Invoice"}
            </Text>
            <StatusBadge status={inv.status} />
          </View>

          {/* Actions in ⋯ */}
          {!isVoid && (
            <Pressable
              hitSlop={8}
              style={styles.moreBtn}
              onPress={() => {
                const opts: string[] = [];
                if (isDraft) opts.push("Issue Invoice");
                if (!isDraft && hasBalance) opts.push("Record Payment");
                if (!isDraft) opts.push("Download PDF");

                if (!opts.length) return;

                Alert.alert(
                  inv.number ? `Invoice ${inv.number}` : "Invoice",
                  "Choose an action",
                  [
                    ...opts.map((label) => ({
                      text: label,
                      onPress: () => {
                        if (label === "Issue Invoice") handleIssue();
                        if (label === "Record Payment") setPaymentOpen(true);
                        if (label === "Download PDF") handleDownloadPdf();
                      },
                    })),
                    { text: "Cancel", style: "cancel" },
                  ],
                );
              }}
            >
              <Ionicons
                name="ellipsis-horizontal"
                size={20}
                color={Colors.foreground}
              />
            </Pressable>
          )}
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
        >
          {/* Invoice meta */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Invoice Details</Text>

            <View style={styles.metaGrid}>
              {[
                {
                  label: "Order",
                  value: inv.meta?.orderNumber
                    ? `#${inv.meta.orderNumber}`
                    : "—",
                },
                { label: "Currency", value: inv.currency },
                {
                  label: "Issued",
                  value: inv.issuedAt ? (
                    <FormattedDate date={inv.issuedAt} />
                  ) : (
                    "—"
                  ),
                },
                {
                  label: "Due",
                  value: inv.dueAt ? <FormattedDate date={inv.dueAt} /> : "—",
                },
              ].map((m) => (
                <View key={m.label} style={styles.metaItem}>
                  <Text style={styles.metaLabel}>{m.label}</Text>
                  <Text style={styles.metaValue}>{m.value}</Text>
                </View>
              ))}
            </View>

            <View style={styles.divider} />

            <SummaryRow
              label="Subtotal"
              value={formatMoneyNGN(minorToMajor(inv.subtotalMinor))}
            />
            <SummaryRow
              label="Tax"
              value={formatMoneyNGN(minorToMajor(inv.taxMinor))}
            />
            <SummaryRow
              label="Total"
              value={formatMoneyNGN(minorToMajor(inv.totalMinor))}
              bold
            />

            {inv.paidMinor > 0 && (
              <>
                <View style={styles.divider} />
                <SummaryRow
                  label="Paid"
                  value={formatMoneyNGN(minorToMajor(inv.paidMinor))}
                />
                <SummaryRow
                  label="Balance Due"
                  value={formatMoneyNGN(minorToMajor(inv.balanceMinor))}
                  bold
                />
              </>
            )}
          </View>

          {/* Line items */}
          <InvoiceLinesCard
            lines={lines}
            inv={inv}
            taxes={taxes}
            isDraft={isDraft} // ← must be true for draft invoices
            invoiceId={invoiceId} // ← must be passed
          />

          <View style={{ height: 40 }} />
        </ScrollView>

        <RecordPaymentSheet
          open={paymentOpen}
          onClose={() => setPaymentOpen(false)}
          invoiceId={invoiceId}
          currency={inv.currency}
          defaultAmountMinor={inv.balanceMinor}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorText: { fontSize: 14, color: Colors.placeholder },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerCenter: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  },
  headerTitle: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  moreBtn: { padding: 4 },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, gap: 12 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: Colors.foreground },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metaItem: { width: "47%" },
  metaLabel: { fontSize: 11, color: Colors.placeholder, marginBottom: 2 },
  metaValue: { fontSize: 13, fontWeight: "500", color: Colors.foreground },
  divider: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginVertical: 4,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
  },
  summaryLabel: { fontSize: 13, color: Colors.placeholder },
  summaryValue: { fontSize: 13, fontWeight: "500", color: Colors.foreground },
  summaryValueBold: { fontSize: 15, fontWeight: "700" },
  actionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
});
