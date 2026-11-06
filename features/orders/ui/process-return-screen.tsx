import { useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { EmptyState } from "@/shared/ui/empty-state";
import { SkeletonDetailCard } from "@/shared/ui/skeleton";
import { Button } from "@/shared/ui/button";
import { DropdownButton } from "@/shared/ui/dropdown-button";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";
import { usePersonLocations } from "@/shared/hooks/use-person-locations";
import { useGetOrder } from "../hooks/use-orders";
import { useGetReturn, useProcessReturn } from "../hooks/use-returns";
import { isOpenReturn, returnStatus } from "../constants/return-status";
import { AddOrderItemSheet, type PickedVariant } from "./add-order-item-sheet";
import type {
  ReturnItemDisposition,
  ReturnItemResolution,
} from "../types/return.type";

type LineDraft = {
  disposition: ReturnItemDisposition;
  restockLocationId: string;
  resolution: ReturnItemResolution;
  exchange: PickedVariant | null;
};

const DISPOSITIONS: { value: ReturnItemDisposition; label: string }[] = [
  { value: "restocked", label: "Restock" },
  { value: "missing", label: "Missing" },
  { value: "discarded", label: "Discard" },
  { value: "other", label: "Other" },
];

const RESOLUTIONS: { value: ReturnItemResolution; label: string }[] = [
  { value: "refund", label: "Refund" },
  { value: "exchange", label: "Exchange" },
  { value: "none", label: "No payout" },
];

function Chips<T extends string>({
  options,
  value,
  onChange,
  disabled,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onChange(o.value)}
            disabled={disabled}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Step 2 of a return (admin's ProcessReturnClient): two decisions per
 * line — what physically happened to the item, and what the customer gets
 * for it. They don't have to match: an item can be discarded and still
 * refunded, or restocked and exchanged instead.
 */
export function ProcessReturnScreen({ returnId }: { returnId: string }) {
  const contentWidth = useContentWidth();
  const { money } = useFormatMoney();
  const { activeStoreId } = useStoreScope();

  const { data: ret, isLoading: returnLoading } = useGetReturn(returnId);
  const { data: order, isLoading: orderLoading } = useGetOrder(ret?.orderId);
  const { data: storeLocationList = [] } = useGetStoreLocations(activeStoreId);
  // Restocking is acting at a location: only where this person works,
  // starting where they're working now (docs/location-access).
  const { mine: locations, preferredId } = usePersonLocations(
    storeLocationList as any[],
    (l) => l.locationId as string,
  );
  const processReturn = useProcessReturn();

  const [drafts, setDrafts] = useState<Record<string, LineDraft>>({});
  const [exchangePickerFor, setExchangePickerFor] = useState<string | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const orderItemsById = useMemo(
    () => new Map((order?.items ?? []).map((it) => [it.id, it])),
    [order],
  );

  // Restock where they're working; the picker below shows only when
  // they work at more than one location here.
  const defaultLocationId = preferredId ?? "";
  const locationOptions = (locations as any[]).map((l) => ({
    label: l.name as string,
    value: l.locationId as string,
  }));

  const getDraft = (returnItemId: string): LineDraft =>
    drafts[returnItemId] ?? {
      disposition: "restocked",
      restockLocationId: defaultLocationId,
      resolution: "refund",
      exchange: null,
    };

  const setDraft = (returnItemId: string, patch: Partial<LineDraft>) => {
    setError(null);
    setDrafts((prev) => ({
      ...prev,
      [returnItemId]: { ...getDraft(returnItemId), ...patch },
    }));
  };

  const loading = returnLoading || (!!ret && orderLoading);
  const processable = !!ret && isOpenReturn(ret.status);
  const status = ret ? returnStatus(ret.status) : null;

  const submit = () => {
    if (!ret) return;
    for (const item of ret.items) {
      const draft = getDraft(item.id);
      const name = orderItemsById.get(item.orderItemId)?.name ?? "this line";
      if (draft.disposition === "restocked" && !draft.restockLocationId) {
        setError(`Select a restock location for ${name}`);
        return;
      }
      if (draft.resolution === "exchange" && !draft.exchange) {
        setError(`Pick a replacement item for ${name}`);
        return;
      }
    }
    setError(null);
    processReturn.mutate(
      {
        returnId,
        orderId: ret.orderId,
        input: {
          items: ret.items.map((item) => {
            const draft = getDraft(item.id);
            return {
              returnItemId: item.id,
              disposition: draft.disposition,
              restockLocationId:
                draft.disposition === "restocked"
                  ? draft.restockLocationId
                  : undefined,
              resolution: draft.resolution,
              exchange:
                draft.resolution === "exchange" && draft.exchange
                  ? {
                      variantId: draft.exchange.variantId,
                      quantity: draft.exchange.quantity,
                    }
                  : undefined,
            };
          }),
        },
      },
      {
        onSuccess: (data) => {
          // An exchange creates a new order: open it, as admin does.
          if (data.exchangeOrder) {
            router.replace(`/(screens)/orders/${data.exchangeOrder.id}` as any);
          } else {
            router.back();
          }
        },
        onError: (err) => setError((err as Error).message),
      },
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.column, contentWidth]}>
        <WashHeader title="Process return" />

        {loading ? (
          <View style={styles.content}>
            <SkeletonDetailCard rows={4} />
            <SkeletonDetailCard rows={4} />
          </View>
        ) : !ret ? (
          <EmptyState
            icon="package"
            title="Return not found"
            description="This return may not exist, or the link is no longer valid."
            primaryAction={{ label: "Go back", onPress: () => router.back() }}
          />
        ) : (
          <>
            <ScrollView
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.intro}>
                <View style={styles.statusRow}>
                  <Text style={styles.statusLabel}>Status</Text>
                  <Text style={[styles.status, { color: status!.color }]}>
                    {status!.label}
                  </Text>
                </View>
                <Text style={styles.introText}>
                  For each item, say what actually happened to it, and
                  separately what the customer gets: a refund, an exchange, or
                  nothing. They don&apos;t have to match — an item can be
                  discarded and still refunded, or restocked and exchanged.
                </Text>
                {ret.reason ? (
                  <Text style={styles.reason}>
                    <Text style={styles.reasonLabel}>Reason: </Text>
                    {ret.reason}
                  </Text>
                ) : null}
              </View>

              {!processable ? (
                <View style={styles.notice}>
                  <Text style={styles.noticeText}>
                    This return is {status!.label.toLowerCase()} and can no
                    longer be processed.
                  </Text>
                </View>
              ) : null}

              {ret.items.map((item) => {
                const orderItem = orderItemsById.get(item.orderItemId);
                const draft = getDraft(item.id);
                return (
                  <View key={item.id} style={styles.card}>
                    <View>
                      <Text style={styles.itemName}>
                        {orderItem?.name ?? "Item"}{" "}
                        <Text style={styles.itemQty}>× {item.quantity}</Text>
                      </Text>
                      {item.reason ? (
                        <Text style={styles.itemReason}>{item.reason}</Text>
                      ) : null}
                    </View>

                    <Text style={styles.label}>What happened to it</Text>
                    <Chips
                      options={DISPOSITIONS}
                      value={draft.disposition}
                      onChange={(v) => setDraft(item.id, { disposition: v })}
                      disabled={!processable}
                    />
                    {draft.disposition === "restocked" &&
                    locationOptions.length > 1 ? (
                      <View style={styles.inline}>
                        <DropdownButton
                          label="Restock location"
                          value={draft.restockLocationId}
                          options={locationOptions}
                          onChange={(v) =>
                            setDraft(item.id, { restockLocationId: v })
                          }
                        />
                      </View>
                    ) : null}

                    <Text style={styles.label}>What the customer gets</Text>
                    <Chips
                      options={RESOLUTIONS}
                      value={draft.resolution}
                      onChange={(v) => setDraft(item.id, { resolution: v })}
                      disabled={!processable}
                    />

                    {draft.resolution === "exchange" ? (
                      draft.exchange ? (
                        <View style={styles.exchange}>
                          <Pressable
                            style={styles.exchangeInfo}
                            onPress={() => setExchangePickerFor(item.id)}
                            disabled={!processable}
                          >
                            <Text style={styles.exchangeName} numberOfLines={1}>
                              {draft.exchange.productName ?? "Product"}
                              {draft.exchange.title
                                ? ` — ${draft.exchange.title}`
                                : ""}
                            </Text>
                            <Text style={styles.exchangeMeta}>
                              × {draft.exchange.quantity}
                              {draft.exchange.unitPrice != null
                                ? ` · ${money(draft.exchange.unitPrice, order?.currency)}`
                                : ""}
                            </Text>
                          </Pressable>
                          <Pressable
                            hitSlop={8}
                            disabled={!processable}
                            onPress={() =>
                              setDraft(item.id, { exchange: null })
                            }
                            accessibilityLabel="Remove the replacement item"
                          >
                            <Feather
                              name="x"
                              size={18}
                              color={Colors.foregroundMuted}
                            />
                          </Pressable>
                        </View>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onPress={() => setExchangePickerFor(item.id)}
                          disabled={!processable}
                        >
                          Pick replacement
                        </Button>
                      )
                    ) : null}
                  </View>
                );
              })}

              {error ? <Text style={styles.error}>{error}</Text> : null}
            </ScrollView>

            {processable ? (
              <View style={styles.footer}>
                <Button onPress={submit} loading={processReturn.isPending}>
                  Confirm & process
                </Button>
                <Button
                  variant="outline"
                  onPress={() => router.back()}
                  disabled={processReturn.isPending}
                >
                  Cancel
                </Button>
              </View>
            ) : null}
          </>
        )}
      </View>

      <AddOrderItemSheet
        open={!!exchangePickerFor}
        onClose={() => setExchangePickerFor(null)}
        currency={order?.currency}
        title="Pick a replacement item"
        submitLabel="Use item"
        single
        onPick={([picked]) => {
          if (picked && exchangePickerFor) {
            setDraft(exchangePickerFor, { exchange: picked });
          }
          setExchangePickerFor(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  intro: { gap: 8 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusLabel: { fontSize: 13, color: Colors.foregroundMuted },
  status: { fontSize: 13, fontWeight: "600" },
  introText: { fontSize: 13, color: Colors.foregroundMuted, lineHeight: 19 },
  reason: { fontSize: 13, color: Colors.foreground },
  reasonLabel: { color: Colors.foregroundMuted },
  notice: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    padding: 12,
  },
  noticeText: { fontSize: 13, color: Colors.foregroundMuted },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 8,
  },
  itemName: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  itemQty: { fontWeight: "400", color: Colors.foregroundMuted },
  itemReason: { marginTop: 2, fontSize: 12, color: Colors.placeholder },
  label: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  chipText: { fontSize: 13, fontWeight: "500", color: Colors.foreground },
  chipTextActive: { color: Colors.primary, fontWeight: "600" },
  inline: { flexDirection: "row" },
  exchange: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 10,
    backgroundColor: Colors.muted,
  },
  exchangeInfo: { flex: 1, gap: 2 },
  exchangeName: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  exchangeMeta: { fontSize: 12, color: Colors.foregroundMuted },
  error: { fontSize: 13, color: Colors.error },
  footer: {
    padding: 16,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    backgroundColor: Colors.card,
  },
});
