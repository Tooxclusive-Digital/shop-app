import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import {
  AddOrderItemSheet,
  type PickedVariant,
} from "@/features/orders/ui/add-order-item-sheet";
import { EditCustomerSheet } from "@/features/orders/ui/edit-customer-sheet";
import type { CustomerSearchRow } from "@/features/orders/hooks/use-customer-search";
import { useCreateQuote } from "../hooks/use-quotes";

type Line = {
  variantId: string;
  productName: string | null;
  title: string;
  imageUrl: string | null;
  quantity: number;
  /** The product's price, which the quote starts from. */
  price: number | null;
};

const variantLabel = (title?: string | null) =>
  title && title !== "Default Title" ? title : null;

/**
 * Create a quote with its items, as admin's New quote page (#167, #168):
 * who it's for, the products (each at its product's price), the note and
 * payment terms, saved in one call (POST /quotes takes items). Prices,
 * tax and discounts are set on the quote afterwards, as before. It
 * replaces a sheet that made an empty quote.
 */
export function NewQuoteScreen() {
  const contentWidth = useContentWidth();
  const { activeStoreId, activeStoreCurrency } = useStoreScope();
  const { money } = useFormatMoney();
  const createQuote = useCreateQuote();
  const currency = activeStoreCurrency ?? "NGN";

  const [customerId, setCustomerId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [itemSheetOpen, setItemSheetOpen] = useState(false);
  const [customerSheetOpen, setCustomerSheetOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subtotal = lines.reduce((s, l) => s + (l.price ?? 0) * l.quantity, 0);

  const updateLines = (fn: (prev: Line[]) => Line[]) => {
    setError(null);
    setLines(fn);
  };

  const addPicked = (p: PickedVariant) =>
    updateLines((prev) => {
      const i = prev.findIndex((l) => l.variantId === p.variantId);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], quantity: next[i].quantity + p.quantity };
        return next;
      }
      return [
        ...prev,
        {
          variantId: p.variantId,
          productName: p.productName,
          title: p.title,
          imageUrl: p.imageUrl ?? null,
          quantity: p.quantity,
          price: p.unitPrice,
        },
      ];
    });

  // A linked customer fills the name and email; clearing it leaves what's
  // typed.
  const pickCustomer = (c: CustomerSearchRow) => {
    setCustomerId(c.id);
    const name = [c.firstName, c.lastName].filter(Boolean).join(" ");
    setCustomerName(name);
    setCustomerEmail(c.email ?? "");
    setError(null);
  };

  const handleCreate = async () => {
    if (!customerName.trim()) {
      setError("Customer name is required");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(customerEmail.trim())) {
      setError("Enter the customer's email");
      return;
    }
    setError(null);
    try {
      const created = await createQuote.mutateAsync({
        storeId: activeStoreId ?? "",
        customerId,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerNote: customerNote.trim() || null,
        paymentTerms: paymentTerms.trim() || null,
        meta: { isAdmin: true },
        items: lines.map((l) => ({
          variantId: l.variantId,
          name: l.productName ?? l.title ?? "Item",
          variantLabel: variantLabel(l.title),
          imageUrl: l.imageUrl,
          quantity: l.quantity,
        })),
      });
      router.replace(`/(screens)/quotes/${created.id}` as any);
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ?? "Could not create quote — please try again.",
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="New quote" onBack={() => router.back()} />
        <KeyboardAwareScrollView
          style={styles.body}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.bodyContent}
        >
          {/* Who it's for, as the quote's Quote Details card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Quote Details</Text>

            <Pressable
              style={styles.pickRow}
              onPress={() => setCustomerSheetOpen(true)}
            >
              <Feather name="search" size={15} color={Colors.primary} />
              <Text style={styles.pickRowText} numberOfLines={1}>
                {customerId
                  ? customerName || "Linked customer"
                  : "Link a customer from your list"}
              </Text>
              {customerId ? (
                <Pressable
                  hitSlop={8}
                  onPress={() => setCustomerId(null)}
                  accessibilityLabel="Unlink customer"
                >
                  <Feather name="x" size={16} color={Colors.placeholder} />
                </Pressable>
              ) : (
                <Text style={styles.optional}>Optional</Text>
              )}
            </Pressable>

            <Text style={styles.label}>Customer name</Text>
            <TextInput
              style={styles.input}
              value={customerName}
              onChangeText={(v) => {
                setCustomerName(v);
                setError(null);
              }}
              placeholder="John Smith"
              placeholderTextColor={Colors.placeholder}
            />
            <Text style={styles.label}>Customer email</Text>
            <TextInput
              style={styles.input}
              value={customerEmail}
              onChangeText={(v) => {
                setCustomerEmail(v);
                setError(null);
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="customer@email.com"
              placeholderTextColor={Colors.placeholder}
            />
            <Text style={styles.label}>Note from customer</Text>
            <TextInput
              style={[styles.input, styles.textarea]}
              value={customerNote}
              onChangeText={setCustomerNote}
              multiline
              placeholder="What the customer asked for, if anything"
              placeholderTextColor={Colors.placeholder}
            />
          </View>

          {/* Items, as on the quote */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Items{lines.length > 0 ? ` (${lines.length})` : ""}
            </Text>

            {lines.map((l) => {
              const name = l.productName ?? l.title ?? "Product";
              return (
                <View key={l.variantId} style={styles.line}>
                  <View style={styles.lineText}>
                    <Text style={styles.lineName} numberOfLines={2}>
                      {name}
                    </Text>
                    {!!variantLabel(l.title) && (
                      <Text style={styles.lineDetail}>
                        {variantLabel(l.title)}
                      </Text>
                    )}
                    <View style={styles.lineControls}>
                      <Pressable
                        style={[
                          styles.stepBtn,
                          l.quantity <= 1 && styles.stepBtnDisabled,
                        ]}
                        disabled={l.quantity <= 1}
                        onPress={() =>
                          updateLines((prev) =>
                            prev.map((x) =>
                              x.variantId === l.variantId
                                ? { ...x, quantity: x.quantity - 1 }
                                : x,
                            ),
                          )
                        }
                        accessibilityLabel={`One fewer ${name}`}
                      >
                        <Feather
                          name="minus"
                          size={14}
                          color={Colors.foreground}
                        />
                      </Pressable>
                      <Text style={styles.stepValue}>{l.quantity}</Text>
                      <Pressable
                        style={styles.stepBtn}
                        onPress={() =>
                          updateLines((prev) =>
                            prev.map((x) =>
                              x.variantId === l.variantId
                                ? { ...x, quantity: x.quantity + 1 }
                                : x,
                            ),
                          )
                        }
                        accessibilityLabel={`One more ${name}`}
                      >
                        <Feather
                          name="plus"
                          size={14}
                          color={Colors.foreground}
                        />
                      </Pressable>
                      <Text style={styles.rate}>
                        × {l.price != null ? money(l.price, currency) : "—"}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.lineRight}>
                    <Text style={styles.lineTotal}>
                      {l.price != null
                        ? money(l.price * l.quantity, currency)
                        : "—"}
                    </Text>
                    <Pressable
                      hitSlop={8}
                      onPress={() =>
                        updateLines((prev) =>
                          prev.filter((x) => x.variantId !== l.variantId),
                        )
                      }
                      accessibilityLabel={`Remove ${name}`}
                    >
                      <Feather name="trash-2" size={16} color={Colors.error} />
                    </Pressable>
                  </View>
                </View>
              );
            })}

            {lines.length === 0 && (
              <Text style={styles.empty}>
                No items yet. Add products now, or after creating the quote.
              </Text>
            )}

            <Pressable
              style={styles.addBtn}
              onPress={() => setItemSheetOpen(true)}
              disabled={!activeStoreId}
            >
              <Feather name="plus" size={15} color={Colors.primary} />
              <Text style={styles.addBtnText}>Add products</Text>
            </Pressable>
          </View>

          {/* Terms and the total, as the quote's pricing */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pricing</Text>
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Sub Total</Text>
              <Text style={styles.sumValue}>{money(subtotal, currency)}</Text>
            </View>
            <Text style={styles.hint}>
              Discount, shipping and tax are added on the quote.
            </Text>
            <Text style={styles.label}>Payment terms</Text>
            <TextInput
              style={[styles.input, styles.textarea]}
              value={paymentTerms}
              onChangeText={setPaymentTerms}
              multiline
              placeholder="e.g. 50% deposit required, balance due 7 days before delivery"
              placeholderTextColor={Colors.placeholder}
            />
            <Text style={styles.hint}>Printed on the quote PDF.</Text>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button onPress={handleCreate} loading={createQuote.isPending}>
            Create quote
          </Button>
        </KeyboardAwareScrollView>
      </View>

      <AddOrderItemSheet
        open={itemSheetOpen}
        onClose={() => setItemSheetOpen(false)}
        currency={currency}
        onPick={addPicked}
        title="Add product"
        submitLabel="Add to quote"
      />
      {customerSheetOpen && (
        <EditCustomerSheet
          open
          onClose={() => setCustomerSheetOpen(false)}
          storeId={activeStoreId ?? null}
          initialCustomerId={customerId ?? undefined}
          onPick={pickCustomer}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  body: { flex: 1 },
  bodyContent: { padding: 12, gap: 12, paddingBottom: 48 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  hint: { fontSize: 12, color: Colors.foregroundMuted },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    fontSize: 15,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  textarea: { height: 80, paddingTop: 10, textAlignVertical: "top" },
  pickRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pickRowText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.primary,
  },
  optional: { fontSize: 12, color: Colors.placeholder },
  empty: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    textAlign: "center",
    paddingVertical: 12,
  },
  line: {
    flexDirection: "row",
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  lineText: { flex: 1, gap: 2 },
  lineName: { fontSize: 13.5, fontWeight: "600", color: Colors.foreground },
  lineDetail: { fontSize: 12, color: Colors.foregroundMuted },
  lineControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
  },
  stepBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnDisabled: { opacity: 0.4 },
  stepValue: {
    minWidth: 22,
    textAlign: "center",
    fontSize: 13.5,
    fontWeight: "600",
    color: Colors.foreground,
  },
  rate: { fontSize: 12.5, color: Colors.foregroundMuted, marginLeft: 4 },
  lineRight: { alignItems: "flex-end", justifyContent: "space-between" },
  lineTotal: { fontSize: 13.5, fontWeight: "600", color: Colors.foreground },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 2,
  },
  addBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  sumRow: { flexDirection: "row", justifyContent: "space-between" },
  sumLabel: { fontSize: 13, color: Colors.foregroundMuted },
  sumValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
});
