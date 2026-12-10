import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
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
import { useContentWidth } from "@/shared/ui/content-container";
import { BackBar } from "@/shared/ui/back-bar";
import { BottomActionBar } from "@/shared/ui/bottom-action-bar";
import { SectionHeading } from "@/shared/ui/section-heading";
import {
  ActionMenuSheet,
  type ActionMenuItem,
} from "@/shared/ui/action-menu-sheet";
import { format } from "date-fns";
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
import {
  SkeletonDetailCard,
  SkeletonList,
  SkeletonListRow,
} from "@/shared/ui/skeleton";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { Thumb } from "@/shared/ui/thumb";
import { EditTextSheet } from "@/shared/ui/edit-text-sheet";
import { EditQuoteExpirySheet } from "./edit-quote-expiry-sheet";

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
  const downloadPdf = useDownloadQuotePdf();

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
  // A line's description on the PDF (admin #239), and the expiry date.
  const [describeItem, setDescribeItem] = useState<QuoteItem | null>(null);
  const [expiryOpen, setExpiryOpen] = useState(false);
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


  // Everything that isn't the bottom bar's job, in ⋯ (as the order page).
  const canEdit = canUpdate && !isLocked;
  const menuItems: ActionMenuItem[] = [];
  if (quote) {
    if (!isLocked) {
      menuItems.push({
        label: "Add custom item",
        icon: "edit-3",
        onPress: () => setAddCustomItemOpen(true),
      });
    }
    if (canEdit) {
      menuItems.push({
        label: quote.customerId ? "Change customer" : "Link a customer",
        icon: "user",
        onPress: () => setBillToOpen(true),
      });
    }
    menuItems.push({
      label: "Download PDF",
      icon: "download",
      onPress: () => handleDownloadPdf(),
    });
  }

  // The bar: what moves the quote on. Open order once it has one;
  // otherwise Create order, with Send beside it.
  const canSend = !!quote && canUpdate && !isArchived && !hasOrder;
  const primary = !quote
    ? undefined
    : hasOrder
      ? {
          label: "Open order",
          onPress: () =>
            router.push(`/orders/${quote.convertedOrderId}` as any),
        }
      : // The convert endpoint checks quotes.update (quote.controller),
        // so either permission is enough here.
        !isLocked && (canConvert || canUpdate)
        ? {
            label: "Create order",
            onPress: () =>
              router.push(`/(screens)/quotes/${quoteId}/convert` as any),
          }
        : undefined;
  const secondary = canSend
    ? {
        label: quote?.sentAt ? "Send again" : "Send",
        onPress: () => setSendOpen(true),
      }
    : undefined;

  const statusCfg = quote ? QUOTE_STATUS_CONFIG[quote.status] : undefined;
  const fmtDate = (d?: string | null) =>
    d ? format(new Date(d), "d MMM yyyy") : null;
  const subtitle = quote
    ? [
        fmtDate(quote.createdAt),
        quote.sentAt ? `Sent ${fmtDate(quote.sentAt)}` : "Not sent",
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
  const customerLabel =
    quote?.customerName || quote?.customerEmail || "No customer";
  const initials =
    quote?.customerName
      ?.split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.contentColumn, contentWidth]}>
        <BackBar
          onMore={
            quote && menuItems.length ? () => setMoreMenuOpen(true) : undefined
          }
        />

        {isLoading ? (
          <KeyboardAwareScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <SkeletonDetailCard rows={4} />
            <SkeletonList
              count={3}
              bare
              RowComponent={() => <SkeletonListRow lines={2} />}
            />
          </KeyboardAwareScrollView>
        ) : !quote ? (
          <View style={styles.loadingBox}>
            <Text style={styles.errorText}>Quote not found.</Text>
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
            <View style={styles.titleBlock}>
              <Text style={styles.title} accessibilityRole="header">
                {quote.quoteNumber ? `#${quote.quoteNumber}` : "Quote"}
              </Text>
              {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
            </View>

            {/* Who it's for. Change is on the heading while the quote can
                still change; the row opens the customer when it's
                linked to one. */}
            <View style={styles.section}>
              <SectionHeading
                title="Customer"
                action={
                  canEdit
                    ? {
                        label: quote.customerId ? "Change" : "Link",
                        onPress: () => setBillToOpen(true),
                      }
                    : undefined
                }
              />
              <Pressable
                style={({ pressed }) => [
                  styles.customer,
                  pressed && styles.pressed,
                ]}
                disabled={!quote.customerId}
                onPress={() =>
                  router.push(`/(screens)/customers/${quote.customerId}` as any)
                }
                accessibilityRole={quote.customerId ? "button" : undefined}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{initials}</Text>
                </View>
                <View style={styles.customerText}>
                  <Text style={styles.customerName} numberOfLines={1}>
                    {customerLabel}
                  </Text>
                  {!!quote.customerName && !!quote.customerEmail && (
                    <Text style={styles.customerSub} numberOfLines={1}>
                      {quote.customerEmail}
                    </Text>
                  )}
                </View>
                {!!quote.customerId && (
                  <Feather
                    name="chevron-right"
                    size={18}
                    color={Colors.placeholder}
                  />
                )}
              </Pressable>
              {!!quote.customerNote && (
                <View style={styles.note}>
                  <Text style={styles.noteLabel}>Their note</Text>
                  <Text style={styles.noteText}>{quote.customerNote}</Text>
                </View>
              )}
            </View>

            <View style={styles.section}>
              <SectionHeading title="Details" />
              <View>
                {/* A status you change, not tabs you switch between: a
                    row that opens the list. Read-only once converted,
                    archived or turned into an order. */}
                <KeyValueRow
                  label="Status"
                  value={
                    <StatusDot
                      label={statusCfg?.label ?? quote.status}
                      color={statusCfg?.color ?? Colors.cancelledText}
                    />
                  }
                  onPress={
                    canEdit && !hasOrder ? () => setStatusOpen(true) : undefined
                  }
                  accessibilityLabel="Change status"
                />
                <KeyValueRow
                  label="Created"
                  value={fmtDate(quote.createdAt) ?? "—"}
                />
                <KeyValueRow
                  label="Sent"
                  value={fmtDate(quote.sentAt) ?? "Not sent"}
                />
                {/* "Valid until" on the PDF and email (admin #239). */}
                <KeyValueRow
                  label="Expires"
                  value={fmtDate(quote.expiresAt) ?? "No date"}
                  onPress={canEdit ? () => setExpiryOpen(true) : undefined}
                  accessibilityLabel="Change expiry date"
                  last
                />
              </View>
            </View>

            <View style={styles.section}>
              <SectionHeading
                title={`Items (${quote.items?.length ?? 0})`}
                action={
                  !isLocked
                    ? { label: "Add", onPress: () => setAddItemsOpen(true) }
                    : undefined
                }
              />
              {(quote.items ?? []).length === 0 ? (
                <Text style={styles.emptyText}>No items yet.</Text>
              ) : (
                <View>
                  {(quote.items ?? []).map((item, i) => {
                    const priced = item.unitPriceMinor !== null;
                    const tax = item.taxName
                      ? `${item.taxName} ${(item.taxRateBps / 100).toFixed(2)}%`
                      : "No tax";
                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.item,
                          i < quote.items.length - 1 && styles.divider,
                        ]}
                      >
                        <Thumb uri={item.imageUrl} />
                        <View style={styles.itemInfo}>
                          <View style={styles.itemTop}>
                            <Text style={styles.itemName} numberOfLines={2}>
                              {item.nameSnapshot}
                              {!item.productId && !item.variantId && (
                                <Text style={styles.custom}> · Custom</Text>
                              )}
                            </Text>
                            {priced && (
                              <Text style={styles.lineTotal}>
                                {money(item.unitPriceMinor! * item.quantity)}
                              </Text>
                            )}
                          </View>
                          {!!item.variantSnapshot && (
                            <Text style={styles.itemSub}>
                              {item.variantSnapshot}
                            </Text>
                          )}
                          {/* The variant's size, in its own unit (#221). */}
                          {!!item.dimensions && (
                            <Text style={styles.itemSub}>
                              {item.dimensions}
                            </Text>
                          )}
                          {/* Printed under the item on the PDF. */}
                          {item.lineNote ? (
                            <Text
                              style={styles.description}
                              onPress={
                                isLocked
                                  ? undefined
                                  : () => setDescribeItem(item)
                              }
                              suppressHighlighting
                            >
                              {item.lineNote}
                            </Text>
                          ) : !isLocked ? (
                            <Text
                              style={[styles.itemSub, styles.link]}
                              onPress={() => setDescribeItem(item)}
                              suppressHighlighting
                            >
                              Add description
                            </Text>
                          ) : null}
                          {/* Price and tax as text; the parts you can
                              change are blue and open their sheet. */}
                          <Text style={styles.itemSub}>
                            {item.quantity} ×{" "}
                            <Text
                              style={!isLocked && styles.link}
                              onPress={
                                isLocked
                                  ? undefined
                                  : () => setEditPriceItem(item)
                              }
                              suppressHighlighting
                            >
                              {priced
                                ? money(item.unitPriceMinor)
                                : "Set a price"}
                            </Text>
                            {" · "}
                            <Text
                              style={!isLocked && styles.link}
                              onPress={
                                isLocked ? undefined : () => setTaxItem(item)
                              }
                              suppressHighlighting
                            >
                              {tax}
                            </Text>
                          </Text>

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
                                accessibilityLabel="One fewer"
                              >
                                <Feather
                                  name="minus"
                                  size={16}
                                  color={Colors.foreground}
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
                                  accessibilityLabel="Quantity"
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
                                accessibilityLabel="One more"
                              >
                                <Feather
                                  name="plus"
                                  size={16}
                                  color={Colors.foreground}
                                />
                              </Pressable>
                              <Pressable
                                hitSlop={8}
                                onPress={() => handleRemoveItem(item.id)}
                                style={styles.remove}
                                accessibilityLabel={`Remove ${item.nameSnapshot}`}
                              >
                                <Text style={styles.removeText}>Remove</Text>
                              </Pressable>
                            </View>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
              <View style={styles.pricing}>
                <QuotePricingPanel quote={quote} isLocked={isLocked} />
              </View>
            </View>
          </KeyboardAwareScrollView>
        )}

        {quote && <BottomActionBar primary={primary} secondary={secondary} />}

        {quote && (
          <ActionMenuSheet
            open={moreMenuOpen}
            onClose={() => setMoreMenuOpen(false)}
            title={quote.quoteNumber ? `#${quote.quoteNumber}` : "Quote"}
            items={menuItems}
          />
        )}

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
        {describeItem && (
          <EditTextSheet
            title="Description"
            initialValue={describeItem.lineNote ?? ""}
            placeholder="e.g. 100% cotton, 400 thread count"
            hint="Printed under the item on the quote PDF. Start a line with - for a bullet."
            multiline
            onSave={(text) =>
              updateItems.mutateAsync({
                quoteId,
                items: [{ itemId: describeItem.id, note: text || null }],
              })
            }
            onClose={() => setDescribeItem(null)}
          />
        )}
        {expiryOpen && quote && (
          <EditQuoteExpirySheet
            quoteId={quoteId}
            expiresAt={quote.expiresAt ?? null}
            onClose={() => setExpiryOpen(false)}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorText: { fontSize: 14, color: Colors.foregroundMuted },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 26,
  },
  pressed: { opacity: 0.6 },
  titleBlock: { gap: 2 },
  title: {
    fontSize: 20,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: Colors.foreground,
  },
  subtitle: { fontSize: 13, color: Colors.foregroundMuted },
  section: { gap: 6 },
  customer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  customerText: { flex: 1, minWidth: 0, gap: 2 },
  customerName: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  customerSub: { fontSize: 13, color: Colors.foregroundMuted },
  note: { gap: 2, paddingTop: 6 },
  noteLabel: { fontSize: 13, color: Colors.foregroundMuted },
  noteText: { fontSize: 15, lineHeight: 21, color: Colors.foreground },
  emptyText: {
    fontSize: 14,
    color: Colors.foregroundMuted,
    paddingVertical: 8,
  },
  item: { flexDirection: "row", gap: 12, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  itemImage: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.muted,
  },
  itemInfo: { flex: 1, gap: 3 },
  itemTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  itemName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: Colors.foreground,
  },
  custom: { fontSize: 13, fontWeight: "400", color: Colors.foregroundMuted },
  lineTotal: {
    fontSize: 15,
    fontWeight: "500",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  itemSub: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    fontVariant: ["tabular-nums"],
  },
  link: { color: Colors.primary },
  description: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.foreground,
    marginTop: 2,
  },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyBtnDisabled: { opacity: 0.4 },
  qtyDisplay: { minWidth: 32, alignItems: "center", justifyContent: "center" },
  qtyText: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  qtyInput: {
    width: 48,
    height: 32,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 8,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
  },
  remove: { marginLeft: "auto" },
  removeText: { fontSize: 14, fontWeight: "500", color: Colors.error },
  pricing: { marginTop: 4 },
});
