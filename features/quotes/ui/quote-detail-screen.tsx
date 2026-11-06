import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  Image,
  RefreshControl,
  TextInput,
} from "react-native";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useGetQuote,
  useUpdateQuoteStatus,
  useUpdateQuoteItems,
  useRemoveQuoteItems,
  useConvertQuoteToOrder,
  useDownloadQuotePdf,
  useUpdateQuote,
  useAddQuoteItems,
} from "../hooks/use-quotes";
import { SendQuoteSheet } from "./send-quote-sheet";
import { EditCustomerSheet } from "@/features/orders/ui/edit-customer-sheet";
import type { CustomerSearchRow } from "@/features/orders/hooks/use-customer-search";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { QUOTE_STATUS_CONFIG } from "../constants/quote-status";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { ConvertQuoteSheet } from "./convert-quote-sheet";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useQuotePermissions } from "../hooks/use-quote-permissions";
import { AddOrderItemSheet } from "@/features/orders/ui/add-order-item-sheet";
import { EditQuoteItemPriceSheet } from "./edit-quote-item-price-sheet";
import { AddQuoteCustomItemSheet } from "./add-quote-custom-item-sheet";
import { QuoteItemTaxSheet } from "./quote-item-tax-sheet";
import { QuotePricingPanel } from "./quote-pricing-panel";
import { KeyValueRow } from "@/shared/ui/key-value-row";
import { StatusDot } from "@/shared/ui/status-dot";
import { OptionSheet } from "@/shared/ui/option-sheet";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import * as Linking from "expo-linking";
import type { QuoteStatus, QuoteItem } from "../types/quote.type";
import { FormattedDate } from "@/shared/utils/format-date";
import {
  SkeletonBox,
  SkeletonDetailCard,
  SkeletonList,
  SkeletonListRow,
} from "@/shared/ui/skeleton";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { QuoteActionsMenuSheet } from "./quote-actions-menu-sheet";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

const STATUSES: {
  label: string;
  value: QuoteStatus;
  description: string;
}[] = [
  { label: "New", value: "new", description: "Not picked up yet" },
  {
    label: "In progress",
    value: "in_progress",
    description: "You're working on it",
  },
  {
    label: "Converted",
    value: "converted",
    description: "Became an order. The quote can't be edited after.",
  },
  {
    label: "Archived",
    value: "archived",
    description: "Closed without an order. The quote can't be edited after.",
  },
];

export function QuoteDetailScreen({ quoteId }: { quoteId: string }) {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();
  const { data: quote, isLoading, refetch } = useGetQuote(quoteId);
  const updateStatus = useUpdateQuoteStatus();
  const updateItems = useUpdateQuoteItems();
  const removeItems = useRemoveQuoteItems();
  const convertMut = useConvertQuoteToOrder();
  const downloadPdf = useDownloadQuotePdf();

  const [convertOpen, setConvertOpen] = useState(false);
  const { permissions } = useAuthPermissions();
  const { canConvert, canUpdate } = useQuotePermissions(permissions);
  const updateQuote = useUpdateQuote();
  const addQuoteItems = useAddQuoteItems();
  const [sendOpen, setSendOpen] = useState(false);
  const [billToOpen, setBillToOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [addItemsOpen, setAddItemsOpen] = useState(false);
  const [addCustomItemOpen, setAddCustomItemOpen] = useState(false);
  const [editingQty, setEditingQty] = useState<{
    id: string;
    value: string;
  } | null>(null);
  const [editPriceItem, setEditPriceItem] = useState<QuoteItem | null>(null);
  const [taxItem, setTaxItem] = useState<QuoteItem | null>(null);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const isConverted = quote?.status === "converted";
  const isArchived = quote?.status === "archived";
  const isLocked = isConverted || isArchived;
  const hasOrder = !!quote?.convertedOrderId;

  const handleStatusChange = (status: QuoteStatus) => {
    if (!quote) return;

    // Converted/Archived lock the quote afterward (see isLocked above) —
    // worth a confirmation, unlike New ↔ In Progress which is a
    // reversible, low-stakes toggle.
    if (status === "converted" || status === "archived") {
      const label = STATUSES.find((s) => s.value === status)?.label ?? status;
      Alert.alert(
        `Mark as ${label}?`,
        status === "archived"
          ? "Archived quotes can no longer be edited."
          : "Converted quotes can no longer be edited.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: label,
            style: status === "archived" ? "destructive" : "default",
            onPress: () => updateStatus.mutate({ id: quote.id, status }),
          },
        ],
      );
      return;
    }

    updateStatus.mutate({ id: quote.id, status });
  };

  // Who the quote bills, as admin's Bill To: picking a customer links it
  // and fills the quote's name and email from their record.
  const changeBillTo = (c: CustomerSearchRow) => {
    if (!quote || c.id === quote.customerId) return;
    const name = [c.firstName, c.lastName].filter(Boolean).join(" ");
    updateQuote.mutate(
      {
        id: quote.id,
        customerId: c.id,
        ...(name ? { customerName: name } : {}),
        ...(c.email ? { customerEmail: c.email } : {}),
      },
      {
        onError: (e: any) =>
          Alert.alert(
            "Customer not changed",
            getApiErrorMessage(e) ?? "Please try again.",
          ),
      },
    );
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
      Alert.alert(
        "Error",
        getApiErrorMessage(e) ?? "Could not generate PDF — please try again.",
      );
    }
  };

  const handleConvert = async (values: any) => {
    try {
      const res = await convertMut.mutateAsync({ quoteId, payload: values });
      setConvertOpen(false);
      router.push(`/orders/${res.orderId}` as any);
    } catch (e: any) {
      Alert.alert(
        "Error",
        getApiErrorMessage(e) ?? "Could not convert quote — please try again.",
      );
    }
  };

  const moreMenuItems: { label: string; icon: keyof typeof Feather.glyphMap; onPress: () => void }[] = [];
  if (quote) {
    if (!isLocked) {
      moreMenuItems.push({
        label: "Add Items",
        icon: "plus-circle",
        onPress: () => setAddItemsOpen(true),
      });
    }
    if (hasOrder) {
      moreMenuItems.push({
        label: "Open Order",
        icon: "external-link",
        onPress: () => router.push(`/orders/${quote.convertedOrderId}` as any),
      });
    }
    if (!isLocked && !hasOrder) {
      moreMenuItems.push({
        label: "Create Order",
        icon: "repeat",
        onPress: () => setConvertOpen(true),
      });
    }
    if (canUpdate && !isArchived && !hasOrder) {
      moreMenuItems.push({
        label: quote.sentAt ? "Send again" : "Send to customer",
        icon: "send",
        onPress: () => setSendOpen(true),
      });
    }
    moreMenuItems.push({
      label: "Download PDF",
      icon: "download",
      onPress: () => handleDownloadPdf(),
    });
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader
            title={
              quote
                ? quote.quoteNumber
                  ? `#${quote.quoteNumber}`
                  : "Quote"
                : ""
            }
            right={
              quote ? (
                <Pressable
                  hitSlop={8}
                  style={styles.roundBackBtn}
                  onPress={() => setMoreMenuOpen(true)}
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
              <SkeletonDetailCard rows={2} />
              <View style={styles.card}>
                <SkeletonBox
                  height={15}
                  width="35%"
                  style={{ marginBottom: 8 }}
                />
                <SkeletonList
                  count={3}
                  bare
                  RowComponent={() => <SkeletonListRow hasAvatar lines={2} />}
                />
              </View>
            </KeyboardAwareScrollView>
          ) : !quote ? (
            <View style={styles.loadingBox}>
              <Text style={styles.errorText}>Quote not found.</Text>
            </View>
          ) : (
            <>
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
                {/* Summary card */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Quote details</Text>

                  <View style={styles.metaGrid}>
                    {[
                      { label: "Customer", value: quote.customerName || "—" },
                      { label: "Email", value: quote.customerEmail },
                      {
                        label: "Created",
                        value: <FormattedDate date={quote.createdAt} />,
                      },
                      {
                        label: "Sent",
                        value: quote.sentAt ? (
                          <FormattedDate date={quote.sentAt} />
                        ) : (
                          "Not sent"
                        ),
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

                  {/* A status you change, not tabs you switch between:
                      a row that opens the list of statuses. Read-only
                      once the quote is converted, archived or has an
                      order. */}
                  <KeyValueRow
                    label="Status"
                    value={
                      <StatusDot
                        label={
                          QUOTE_STATUS_CONFIG[quote.status]?.label ??
                          quote.status
                        }
                        color={
                          QUOTE_STATUS_CONFIG[quote.status]?.color ??
                          Colors.cancelledText
                        }
                      />
                    }
                    onPress={
                      canUpdate && !isLocked && !hasOrder
                        ? () => setStatusOpen(true)
                        : undefined
                    }
                    accessibilityLabel="Change status"
                    last
                  />

                  {canUpdate && !isLocked && (
                    <Pressable
                      onPress={() => setBillToOpen(true)}
                      hitSlop={6}
                      disabled={updateQuote.isPending}
                    >
                      <Text style={styles.changeLink}>
                        {quote.customerId
                          ? "Change customer"
                          : "Link a customer from your list"}
                      </Text>
                    </Pressable>
                  )}

                  {!!quote.customerNote && (
                    <>
                      <View style={styles.divider} />
                      <View>
                        <Text style={styles.metaLabel}>Customer note</Text>
                        <Text style={styles.noteText}>
                          {quote.customerNote}
                        </Text>
                      </View>
                    </>
                  )}
                </View>

                {/* Items */}
                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardTitle}>
                      Items ({quote.items?.length ?? 0})
                    </Text>
                    {!isLocked && (
                      <View style={styles.addItemBtnRow}>
                        <Pressable
                          style={styles.addItemBtn}
                          onPress={() => setAddCustomItemOpen(true)}
                        >
                          <Feather
                            name="plus"
                            size={16}
                            color={Colors.primary}
                          />
                          <Text style={styles.addItemText}>Custom</Text>
                        </Pressable>
                        <Pressable
                          style={styles.addItemBtn}
                          onPress={() => setAddItemsOpen(true)}
                        >
                          <Feather
                            name="plus"
                            size={16}
                            color={Colors.primary}
                          />
                          <Text style={styles.addItemText}>Add</Text>
                        </Pressable>
                      </View>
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
                              <Feather
                                name="box"
                                size={18}
                                color={Colors.subtle}
                              />
                            </View>
                          )}

                          <View style={styles.itemInfo}>
                            <Text style={styles.itemName} numberOfLines={2}>
                              {item.nameSnapshot}
                              {!item.productId && !item.variantId && (
                                <Text style={styles.customBadge}>
                                  {" "}
                                  · Custom
                                </Text>
                              )}
                            </Text>
                            {!!item.variantSnapshot && (
                              <Text style={styles.itemVariant}>
                                {item.variantSnapshot}
                              </Text>
                            )}

                            <View style={styles.priceRow}>
                              <Pressable
                                onPress={() =>
                                  !isLocked && setEditPriceItem(item)
                                }
                                disabled={isLocked}
                              >
                                <Text style={styles.unitPrice}>
                                  {item.unitPriceMinor !== null
                                    ? money(item.unitPriceMinor)
                                    : "Not quoted"}
                                  {!isLocked && (
                                    <Text style={styles.editHint}>
                                      {" "}
                                      ·{" "}
                                      {item.unitPriceMinor !== null
                                        ? "edit"
                                        : "set"}
                                    </Text>
                                  )}
                                </Text>
                              </Pressable>
                              {item.unitPriceMinor !== null && (
                                <Text style={styles.lineTotal}>
                                  {money(
                                    item.unitPriceMinor * item.quantity,
                                  )}
                                </Text>
                              )}
                            </View>

                            {!isLocked && (
                              <Pressable
                                style={styles.taxSelector}
                                onPress={() => setTaxItem(item)}
                              >
                                <Text style={styles.taxSelectorText}>
                                  {item.taxName
                                    ? `${item.taxName} (${(item.taxRateBps / 100).toFixed(2)}%)`
                                    : "No tax"}
                                </Text>
                                <Feather
                                  name="edit-2"
                                  size={10}
                                  color={Colors.primary}
                                />
                              </Pressable>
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
                                  <Feather
                                    name="minus"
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
                                  <Feather
                                    name="plus"
                                    size={14}
                                    color={Colors.primary}
                                  />
                                </Pressable>

                                <Pressable
                                  hitSlop={8}
                                  onPress={() => handleRemoveItem(item.id)}
                                  style={styles.removeBtn}
                                >
                                  <Feather
                                    name="trash-2"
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

                {/* Pricing */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Pricing</Text>
                  <QuotePricingPanel quote={quote} isLocked={isLocked} />
                </View>

                {/* Convert hint */}
                {!hasOrder && !isLocked && canConvert && (
                  <Pressable
                    style={styles.convertHint}
                    onPress={() => setConvertOpen(true)}
                  >
                    <Feather name="repeat" size={16} color={Colors.primary} />
                    <Text style={styles.convertHintText}>
                      Tap to convert this quote into an order
                    </Text>
                    <Feather
                      name="chevron-right"
                      size={14}
                      color={Colors.primary}
                    />
                  </Pressable>
                )}

                <View style={{ height: 40 }} />
              </KeyboardAwareScrollView>
            </>
          )}

          {quote && (
            <QuoteActionsMenuSheet
              open={moreMenuOpen}
              onClose={() => setMoreMenuOpen(false)}
              title={quote.quoteNumber ? `#${quote.quoteNumber}` : "Quote"}
              items={moreMenuItems}
            />
          )}

          <ConvertQuoteSheet
            open={convertOpen}
            onClose={() => setConvertOpen(false)}
            quoteId={quoteId}
            defaultCustomerId={quote?.customerId ?? null}
            onConvert={handleConvert}
          />

          {quote && sendOpen && (
            <SendQuoteSheet
              onClose={() => setSendOpen(false)}
              quoteId={quote.id}
              defaultEmail={quote.customerEmail ?? ""}
              sentBefore={!!quote.sentAt}
            />
          )}

          {quote && billToOpen && (
            <EditCustomerSheet
              open
              onClose={() => setBillToOpen(false)}
              storeId={quote.storeId ?? activeStoreId ?? null}
              initialCustomerId={quote.customerId ?? undefined}
              onPick={changeBillTo}
            />
          )}

          <AddOrderItemSheet
            open={addItemsOpen}
            onClose={() => setAddItemsOpen(false)}
            currency={quote?.currency ?? undefined}
            title="Add products"
            submitLabel="Add to quote"
            onPick={(picked) =>
              addQuoteItems.mutateAsync({
                quoteId,
                items: picked.map((p) => ({
                  variantId: p.variantId,
                  quantity: p.quantity,
                })),
              })
            }
          />

          <AddQuoteCustomItemSheet
            open={addCustomItemOpen}
            onClose={() => setAddCustomItemOpen(false)}
            quoteId={quoteId}
          />

          {quote && (
            <OptionSheet
              open={statusOpen}
              title="Quote status"
              options={STATUSES.map((st) => ({
                ...st,
                color: QUOTE_STATUS_CONFIG[st.value]?.color,
              }))}
              value={quote.status}
              onSelect={handleStatusChange}
              onClose={() => setStatusOpen(false)}
            />
          )}
          {editPriceItem && (
            <EditQuoteItemPriceSheet
              open={!!editPriceItem}
              onClose={() => setEditPriceItem(null)}
              quoteId={quoteId}
              item={editPriceItem}
            />
          )}

          {taxItem && (
            <QuoteItemTaxSheet
              open={!!taxItem}
              onClose={() => setTaxItem(null)}
              quoteId={quoteId}
              storeId={activeStoreId}
              item={taxItem}
            />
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
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  addItemBtnRow: { flexDirection: "row", gap: 8 },
  customBadge: {
    fontSize: 12,
    fontWeight: "500",
    color: Colors.placeholder,
  },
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
  changeLink: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  metaItem: { width: "47%" },
  metaLabel: { fontSize: 11, color: Colors.placeholder, marginBottom: 2 },
  metaValue: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
  noteText: { fontSize: 14, color: Colors.foreground, lineHeight: 20 },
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
  itemName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  itemVariant: { fontSize: 11, color: Colors.placeholder },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 2,
  },
  unitPrice: { fontSize: 12, color: Colors.primary },
  editHint: { fontSize: 10, color: Colors.placeholder },
  lineTotal: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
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
  qtyText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  qtyInput: {
    width: 44,
    height: 28,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 8,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    backgroundColor: Colors.primaryLight,
  },
  qtyLabel: { fontSize: 12, color: Colors.placeholder },
  taxSelector: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: Colors.primaryLight,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 2,
  },
  taxSelectorText: { fontSize: 11, fontWeight: "600", color: Colors.primary },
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
