import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
  Image,
  RefreshControl,
  TextInput,
} from "react-native";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useGetQuote,
  useUpdateQuoteStatus,
  useUpdateQuoteItems,
  useRemoveQuoteItems,
  useConvertQuoteToOrder,
  useAddQuoteItems,
  useDownloadQuotePdf,
} from "../hooks/use-quotes";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { QUOTE_STATUS_CONFIG } from "../constants/quote-status";
import { Colors } from "@/shared/constants/colors";
import { ConvertQuoteSheet } from "./convert-quote-sheet";
import { AddQuoteItemsSheet } from "./add-quote-items-sheet";
import * as Linking from "expo-linking";
import type { QuoteStatus, QuoteItem } from "../types/quote.type";
import { FormattedDate } from "@/shared/utils/format-date";
import {
  SkeletonBox,
  SkeletonDetailCard,
  SkeletonList,
  SkeletonListRow,
} from "@/shared/ui/skeleton";

function StatusBadge({ status }: { status: string }) {
  const cfg = QUOTE_STATUS_CONFIG[status] ?? {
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

const STATUSES: { label: string; value: QuoteStatus }[] = [
  { label: "New", value: "new" },
  { label: "In Progress", value: "in_progress" },
  { label: "Converted", value: "converted" },
  { label: "Archived", value: "archived" },
];

export function QuoteDetailScreen({ quoteId }: { quoteId: string }) {
  const { activeStoreId } = useStoreScope();
  const { data: quote, isLoading, refetch } = useGetQuote(quoteId);
  const updateStatus = useUpdateQuoteStatus();
  const updateItems = useUpdateQuoteItems();
  const removeItems = useRemoveQuoteItems();
  const convertMut = useConvertQuoteToOrder();
  const downloadPdf = useDownloadQuotePdf();

  const [convertOpen, setConvertOpen] = useState(false);
  const [addItemsOpen, setAddItemsOpen] = useState(false);
  const [editingQty, setEditingQty] = useState<{
    id: string;
    value: string;
  } | null>(null);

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
            <SkeletonBox height={18} width={120} borderRadius={6} />
            <SkeletonBox height={22} width={64} borderRadius={6} />
          </View>
        </View>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <SkeletonDetailCard rows={4} />
          <SkeletonDetailCard rows={2} />
          <View style={styles.card}>
            <SkeletonBox height={15} width="35%" style={{ marginBottom: 8 }} />
            <SkeletonList
              count={3}
              RowComponent={() => <SkeletonListRow hasAvatar lines={2} />}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!quote) {
    return (
      <View style={styles.loadingBox}>
        <Text style={styles.errorText}>Quote not found.</Text>
      </View>
    );
  }

  const isConverted = quote.status === "converted";
  const isArchived = quote.status === "archived";
  const isLocked = isConverted || isArchived;
  const hasOrder = !!quote.convertedOrderId;

  const handleStatusChange = (status: QuoteStatus) => {
    updateStatus.mutate({ id: quote.id, status });
  };

  const handleRemoveItem = (itemId: string) => {
    Alert.alert("Remove item?", "Remove this item from the quote?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => removeItems.mutate({ quoteId, itemIds: [itemId] }),
      },
    ]);
  };

  const commitQty = (item: QuoteItem) => {
    if (!editingQty || editingQty.id !== item.id) return;
    const parsed = parseInt(editingQty.value, 10);
    setEditingQty(null);
    if (isNaN(parsed) || parsed <= 0 || parsed === item.quantity) return;
    updateItems.mutate({
      quoteId,
      items: [{ itemId: item.id, quantity: parsed }],
    });
  };

  const handleDownloadPdf = async () => {
    try {
      const result = await downloadPdf.mutateAsync({ quoteId });
      if (result.pdfUrl) await Linking.openURL(result.pdfUrl);
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "Failed to generate PDF");
    }
  };

  const handleConvert = async (values: any) => {
    try {
      const res = await convertMut.mutateAsync({ quoteId, payload: values });
      setConvertOpen(false);
      router.push(`/orders/${res.orderId}` as any);
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "Failed to convert quote");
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
              {quote.quoteNumber ? `#${quote.quoteNumber}` : "Quote"}
            </Text>
            <StatusBadge status={quote.status} />
          </View>
          <Pressable
            hitSlop={8}
            style={styles.moreBtn}
            onPress={() => {
              const opts: string[] = [];
              if (!isLocked) opts.push("Add Items");
              if (hasOrder) opts.push("Open Order");
              if (!isLocked && !hasOrder) opts.push("Create Order");
              opts.push("Download PDF");

              Alert.alert(
                quote.quoteNumber ? `#${quote.quoteNumber}` : "Quote",
                "Choose an action",
                [
                  ...opts.map((label) => ({
                    text: label,
                    onPress: () => {
                      if (label === "Add Items") setAddItemsOpen(true);
                      if (label === "Open Order")
                        router.push(`/orders/${quote.convertedOrderId}` as any);
                      if (label === "Create Order") setConvertOpen(true);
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
          {/* Summary card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Quote Details</Text>

            <View style={styles.metaGrid}>
              {[
                { label: "Customer", value: quote.customerName || "—" },
                { label: "Email", value: quote.customerEmail },
                {
                  label: "Created",
                  value: <FormattedDate date={quote.createdAt} />,
                },
                {
                  label: "Updated",
                  value: <FormattedDate date={quote.updatedAt} />,
                },
              ].map((m) => (
                <View key={m.label} style={styles.metaItem}>
                  <Text style={styles.metaLabel}>{m.label}</Text>
                  <Text style={styles.metaValue} numberOfLines={1}>
                    {m.value}
                  </Text>
                </View>
              ))}
            </View>

            {quote.customerNote && (
              <>
                <View style={styles.divider} />
                <View>
                  <Text style={styles.metaLabel}>Customer Note</Text>
                  <Text style={styles.noteText}>{quote.customerNote}</Text>
                </View>
              </>
            )}
          </View>

          {/* Status update — only if not locked */}
          {!isLocked && !hasOrder && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Update Status</Text>
              <View style={styles.statusChips}>
                {STATUSES.filter((s) => s.value !== "all").map((s) => (
                  <Pressable
                    key={s.value}
                    style={[
                      styles.statusChip,
                      quote.status === s.value && styles.statusChipActive,
                    ]}
                    onPress={() => handleStatusChange(s.value)}
                    disabled={updateStatus.isPending}
                  >
                    <Text
                      style={[
                        styles.statusChipText,
                        quote.status === s.value && styles.statusChipTextActive,
                      ]}
                    >
                      {s.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Items */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>
                Items ({quote.items?.length ?? 0})
              </Text>
              {!isLocked && (
                <Pressable
                  style={styles.addItemBtn}
                  onPress={() => setAddItemsOpen(true)}
                >
                  <Ionicons name="add" size={16} color={Colors.primary} />
                  <Text style={styles.addItemText}>Add</Text>
                </Pressable>
              )}
            </View>

            {(quote.items ?? []).length === 0 ? (
              <Text style={styles.emptyText}>No items yet.</Text>
            ) : (
              <View style={styles.itemsList}>
                {(quote.items ?? []).map((item, i) => (
                  <View
                    key={item.id}
                    style={[
                      styles.itemRow,
                      i < quote.items.length - 1 && styles.itemRowBorder,
                    ]}
                  >
                    {item.imageUrl ? (
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={styles.itemImage}
                      />
                    ) : (
                      <View style={styles.itemImagePlaceholder}>
                        <Ionicons
                          name="cube-outline"
                          size={18}
                          color={Colors.subtle}
                        />
                      </View>
                    )}

                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName} numberOfLines={2}>
                        {item.nameSnapshot}
                      </Text>
                      {item.variantSnapshot && (
                        <Text style={styles.itemVariant}>
                          {item.variantSnapshot}
                        </Text>
                      )}

                      {!isLocked && (
                        <View style={styles.qtyRow}>
                          <Pressable
                            style={[
                              styles.qtyBtn,
                              item.quantity <= 1 && styles.qtyBtnDisabled,
                            ]}
                            disabled={
                              item.quantity <= 1 || updateItems.isPending
                            }
                            onPress={() =>
                              updateItems.mutate({
                                quoteId,
                                items: [
                                  {
                                    itemId: item.id,
                                    quantity: item.quantity - 1,
                                  },
                                ],
                              })
                            }
                          >
                            <Ionicons
                              name="remove"
                              size={14}
                              color={Colors.primary}
                            />
                          </Pressable>

                          {editingQty?.id === item.id ? (
                            <TextInput
                              style={styles.qtyInput}
                              value={editingQty.value}
                              onChangeText={(v) =>
                                setEditingQty({ id: item.id, value: v })
                              }
                              onBlur={() => commitQty(item)}
                              onSubmitEditing={() => commitQty(item)}
                              keyboardType="number-pad"
                              autoFocus
                              selectTextOnFocus
                            />
                          ) : (
                            <Pressable
                              onPress={() =>
                                setEditingQty({
                                  id: item.id,
                                  value: String(item.quantity),
                                })
                              }
                              style={styles.qtyDisplay}
                            >
                              <Text style={styles.qtyText}>
                                {item.quantity}
                              </Text>
                            </Pressable>
                          )}

                          <Pressable
                            style={styles.qtyBtn}
                            disabled={updateItems.isPending}
                            onPress={() =>
                              updateItems.mutate({
                                quoteId,
                                items: [
                                  {
                                    itemId: item.id,
                                    quantity: item.quantity + 1,
                                  },
                                ],
                              })
                            }
                          >
                            <Ionicons
                              name="add"
                              size={14}
                              color={Colors.primary}
                            />
                          </Pressable>

                          <Pressable
                            hitSlop={8}
                            onPress={() => handleRemoveItem(item.id)}
                            style={styles.removeBtn}
                          >
                            <Ionicons
                              name="trash-outline"
                              size={16}
                              color={Colors.error}
                            />
                          </Pressable>
                        </View>
                      )}

                      {isLocked && (
                        <Text style={styles.qtyLabel}>
                          Qty: {item.quantity}
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Convert hint */}
          {!hasOrder && !isLocked && (
            <Pressable
              style={styles.convertHint}
              onPress={() => setConvertOpen(true)}
            >
              <Ionicons
                name="swap-horizontal-outline"
                size={16}
                color={Colors.primary}
              />
              <Text style={styles.convertHintText}>
                Tap to convert this quote into an order
              </Text>
              <Ionicons
                name="chevron-forward"
                size={14}
                color={Colors.primary}
              />
            </Pressable>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>

        <ConvertQuoteSheet
          open={convertOpen}
          onClose={() => setConvertOpen(false)}
          quoteId={quoteId}
          onConvert={handleConvert}
        />

        <AddQuoteItemsSheet
          open={addItemsOpen}
          onClose={() => setAddItemsOpen(false)}
          quoteId={quoteId}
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
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: Colors.foreground },
  addItemBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: Colors.primaryLight,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  addItemText: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metaItem: { width: "47%" },
  metaLabel: { fontSize: 11, color: Colors.placeholder, marginBottom: 2 },
  metaValue: { fontSize: 13, fontWeight: "500", color: Colors.foreground },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
  noteText: { fontSize: 13, color: Colors.foreground, lineHeight: 20 },
  statusChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  statusChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  statusChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.placeholder,
  },
  statusChipTextActive: { color: Colors.card },
  itemsList: { gap: 0 },
  itemRow: { flexDirection: "row", gap: 12, paddingVertical: 10 },
  itemRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  itemImage: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: Colors.muted,
  },
  itemImagePlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  itemInfo: { flex: 1, gap: 3 },
  itemName: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  itemVariant: { fontSize: 11, color: Colors.placeholder },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyBtnDisabled: { opacity: 0.4 },
  qtyDisplay: { minWidth: 28, alignItems: "center", justifyContent: "center" },
  qtyText: { fontSize: 14, fontWeight: "700", color: Colors.foreground },
  qtyInput: {
    width: 44,
    height: 28,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 8,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "700",
    color: Colors.foreground,
    backgroundColor: Colors.primaryLight,
  },
  qtyLabel: { fontSize: 12, color: Colors.placeholder },
  removeBtn: { marginLeft: "auto" },
  emptyText: { fontSize: 13, color: Colors.placeholder },
  convertHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  convertHintText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primary,
  },
  orderLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.infoLight,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  orderLinkText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.info,
  },
});
