import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  RefreshControl,
} from "react-native";
import { useState, useCallback } from "react";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useGetInvoiceWithLines,
  useIssueInvoice,
  useGenerateInvoicePdf,
} from "../hooks/use-invoices";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { minorToMajor } from "../utils/invoice.utils";
import { INVOICE_STATUS_CONFIG } from "../constants/invoice-status";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useBillingPermissions } from "@/features/billing/hooks/use-billing-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { InvoiceLinesCard } from "./invoice-lines-card";
import { InvoiceNotesField } from "./invoice-notes-field";
import { router } from "expo-router";
import { RecordPaymentSheet } from "./record-payment-sheet";
import { IssueInvoiceSheet } from "./issue-invoice-sheet";
import * as Linking from "expo-linking";
import { FormattedDate } from "@/shared/utils/format-date";
import { useGetTaxes } from "../hooks/use-taxes";
import {
  SkeletonBox,
  SkeletonDetailCard,
  SkeletonList,
  SkeletonListRow,
} from "@/shared/ui/skeleton";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

function StatusBadge({ status }: { status: string }) {
  const cfg = INVOICE_STATUS_CONFIG[status] ?? {
    label: status,
    bg: "transparent",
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
  const { permissions } = useAuthPermissions();
  const { canIssue, canWritePayments, canUpdateDraft } =
    useBillingPermissions(permissions);
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();
  const { data, isLoading, refetch } = useGetInvoiceWithLines(invoiceId);
  const issueMut = useIssueInvoice();
  const genPdf = useGenerateInvoicePdf();
  const { data: taxes = [] } = useGetTaxes({
    active: true,
    storeId: activeStoreId,
  });

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const inv = data?.invoice;
  const lines = data?.lines ?? [];
  const isDraft = inv?.status === "draft";
  const isVoid = inv?.status === "void";
  const hasBalance = (inv?.balanceMinor ?? 0) > 0;
  // A credit note corrects an issued invoice (a return or refund): never
  // paid, never edited (admin #264).
  const isCreditNote = inv?.type === "credit_note";
  const creditedInvoice = data?.creditedInvoice ?? null;
  const creditNotes = data?.creditNotes ?? [];
  const settledAs =
    inv?.meta?.settlement === "refund"
      ? "Refunded"
      : inv?.meta?.settlement === "store_credit"
        ? "Store credit"
        : inv?.meta?.settlement === "exchange"
          ? `Exchange${inv.meta?.exchangeOrderNumber ? ` (${inv.meta.exchangeOrderNumber})` : ""}`
          : null;
  const docTitle = !inv
    ? ""
    : isCreditNote
      ? `Credit note ${inv.number ?? ""}`.trim()
      : inv.number
        ? `Invoice ${inv.number}`
        : "Draft Invoice";

  const handleIssue = () => setIssueOpen(true);

  const handleConfirmIssue = async (bankAccountId: string) => {
    try {
      await issueMut.mutateAsync({ invoiceId, input: { bankAccountId } });
      setIssueOpen(false);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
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
      Alert.alert("Error", getApiErrorMessage(e) ?? "Could not generate PDF — please try again.");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title={docTitle}
          right={
            inv && !isVoid ? (
              <Pressable
                hitSlop={8}
                style={styles.roundBackBtn}
                onPress={() => {
                  const opts: string[] = [];
                  if (isDraft && canIssue && !isCreditNote)
                    opts.push("Issue Invoice");
                  if (!isDraft && hasBalance && canWritePayments && !isCreditNote)
                    opts.push("Record Payment");
                  if (!isDraft) opts.push("Download PDF");

                  if (!opts.length) return;

                  Alert.alert(
                    docTitle,
                    "Choose an action",
                    [
                      ...opts.map((label) => ({
                        text: label,
                        onPress: () => {
                          if (label === "Issue Invoice") handleIssue();
                          if (label === "Record Payment")
                            setPaymentOpen(true);
                          if (label === "Download PDF") handleDownloadPdf();
                        },
                      })),
                      { text: "Cancel", style: "cancel" },
                    ],
                  );
                }}
              >
                <Feather
                  name="more-horizontal"
                  size={20}
                  color={Colors.foreground}
                />
              </Pressable>
            ) : undefined
          }
        />

        {isLoading ? (
          <KeyboardAwareScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <SkeletonDetailCard rows={4} />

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
          </KeyboardAwareScrollView>
        ) : !inv ? (
          <View style={styles.loadingBox}>
            <Text style={styles.errorText}>Invoice not found.</Text>
          </View>
        ) : (
          <KeyboardAwareScrollView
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
              <Text style={styles.cardTitle}>
                {isCreditNote ? "Credit note details" : "Invoice Details"}
              </Text>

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
                  ...(isCreditNote
                    ? [
                        // Settled: how the credit was given back.
                        { label: "Settled", value: settledAs ?? "—" },
                      ]
                    : [
                        {
                          label: "Due",
                          value: inv.dueAt ? (
                            <FormattedDate date={inv.dueAt} />
                          ) : (
                            "—"
                          ),
                        },
                      ]),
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
                value={money(minorToMajor(inv.subtotalMinor), inv.currency)}
              />
              <SummaryRow
                label="Tax"
                value={money(minorToMajor(inv.taxMinor), inv.currency)}
              />
              <SummaryRow
                label="Total"
                value={money(minorToMajor(inv.totalMinor), inv.currency)}
                bold
              />

              {/* What a credit note corrects, and on an invoice the credit
                  notes against it: each opens. */}
              {isCreditNote && creditedInvoice ? (
                <>
                  <View style={styles.divider} />
                  <Pressable
                    onPress={() =>
                      router.push(
                        `/(screens)/invoices/${creditedInvoice.id}` as never,
                      )
                    }
                    style={styles.linkRow}
                  >
                    <Text style={styles.summaryLabel}>Credits</Text>
                    <Text style={styles.linkText}>
                      Invoice {creditedInvoice.number ?? ""}
                    </Text>
                  </Pressable>
                </>
              ) : null}
              {!isCreditNote && creditNotes.length > 0 ? (
                <>
                  <View style={styles.divider} />
                  {creditNotes.map((n) => (
                    <Pressable
                      key={n.id}
                      onPress={() =>
                        router.push(`/(screens)/invoices/${n.id}` as never)
                      }
                      style={styles.linkRow}
                    >
                      <Text style={styles.summaryLabel}>Credited</Text>
                      <Text style={styles.linkText}>
                        {n.number} ·{" "}
                        {money(minorToMajor(n.totalMinor), inv.currency)}
                      </Text>
                    </Pressable>
                  ))}
                </>
              ) : null}

              {inv.paidMinor > 0 && !isCreditNote && (
                <>
                  <View style={styles.divider} />
                  <SummaryRow
                    label="Paid"
                    value={money(minorToMajor(inv.paidMinor), inv.currency)}
                  />
                  <SummaryRow
                    label="Balance Due"
                    value={money(minorToMajor(inv.balanceMinor), inv.currency)}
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
              isDraft={isDraft}
              invoiceId={invoiceId}
            />

            {!isCreditNote && (
              <InvoiceNotesField
                key={`${invoiceId}:${inv.meta?.notes ?? ""}`}
                invoiceId={invoiceId}
                initialValue={inv.meta?.notes ?? null}
                canEdit={canUpdateDraft && !isVoid}
              />
            )}

            <View style={{ height: 40 }} />
          </KeyboardAwareScrollView>
        )}

        {inv && (
          <>
            <RecordPaymentSheet
              open={paymentOpen}
              onClose={() => setPaymentOpen(false)}
              invoiceId={invoiceId}
              currency={inv.currency}
              defaultAmountMinor={inv.balanceMinor}
              customerId={inv.customerId}
              storeId={inv.storeId ?? activeStoreId}
            />
            <IssueInvoiceSheet
              open={issueOpen}
              onClose={() => setIssueOpen(false)}
              isLoading={issueMut.isPending}
              onConfirm={handleConfirmIssue}
            />
          </>
        )}
      </View>
        </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorText: { fontSize: 14, color: Colors.placeholder },
  roundBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, gap: 12 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
  card: { gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metaItem: { width: "47%" },
  metaLabel: { fontSize: 11, color: Colors.placeholder, marginBottom: 2 },
  metaValue: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  linkRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  linkText: { fontSize: 14, fontWeight: "600", color: Colors.primary },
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
  summaryValue: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  summaryValueBold: { fontSize: 15, fontWeight: "600" },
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
