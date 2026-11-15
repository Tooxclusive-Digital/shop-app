import { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { SectionHeading } from "@/shared/ui/section-heading";
import { KeyValueRow } from "@/shared/ui/key-value-row";
import { SearchField } from "@/shared/ui/search-field";
import { OptionSheet } from "@/shared/ui/option-sheet";
import { BottomActionBar } from "@/shared/ui/bottom-action-bar";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { usePersonLocations } from "@/shared/hooks/use-person-locations";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useVariantSearch } from "@/features/products/hooks/use-variant-search";
import { useGetStoreLocations } from "../../core/hooks/use-inventory";
import type { StoreLocationRow } from "../../core/types/inventory.type";
import { useCreateTransfer, useRequestTransfer } from "../hooks/use-transfers";

type Line = { variantId: string; label: string; quantity: string };

function locationOption(l: StoreLocationRow) {
  return {
    label: l.name,
    value: l.locationId,
    description: `${l.type === "warehouse" ? "Warehouse" : "Store"}${l.isPrimary ? " · Primary" : ""}`,
  };
}

/**
 * A new transfer, on its own page (it was a tall sheet): where from (a
 * location the person works at, starting where they're working now),
 * where to, a reference and note, and the items with quantities.
 * Creating it opens the transfer's own page.
 *
 * As a request (a Sales Lead asking for stock, admin #180) it's the other
 * way round: "To" is where they work, "From" is anywhere else, and the
 * origin accepts or declines it.
 */
export function NewTransferScreen({
  mode = "send",
}: {
  mode?: "send" | "request";
}) {
  const isRequest = mode === "request";
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const createTransfer = useCreateTransfer();
  const requestTransfer = useRequestTransfer();
  const saving = createTransfer.isPending || requestTransfer.isPending;
  const { data: locations = [] } = useGetStoreLocations(activeStoreId);

  const activeLocations = useMemo(
    () => locations.filter((l) => l.isActive),
    [locations],
  );
  // The person's own end ("From" when sending, "To" when requesting) is
  // only where they work; the other end can be anywhere else.
  const { mine, preferredId } = usePersonLocations(
    activeLocations,
    (l) => l.locationId,
  );
  const defaultOwn =
    mine.find((l) => l.locationId === preferredId)?.locationId ??
    mine[0]?.locationId ??
    "";

  const [ownPicked, setOwnPicked] = useState<string | null>(null);
  const ownId = ownPicked ?? defaultOwn;
  const [otherId, setOtherId] = useState("");
  const fromId = isRequest ? otherId : ownId;
  const toId = isRequest ? ownId : otherId;
  // The two ends can't be the same place.
  const pickOwn = (id: string) => {
    setOwnPicked(id);
    if (id === otherId) setOtherId("");
  };
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [picker, setPicker] = useState<"from" | "to" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    options: variants,
    isLoading: variantsLoading,
    search,
    setSearch,
  } = useVariantSearch(activeStoreId, false);

  const otherOptions = activeLocations.filter((l) => l.locationId !== ownId);
  const nameOf = (id: string) =>
    locations.find((l) => l.locationId === id)?.name;

  const addVariant = (variantId: string, label: string) => {
    setError(null);
    setLines((prev) => {
      const i = prev.findIndex((l) => l.variantId === variantId);
      if (i < 0) return [...prev, { variantId, label, quantity: "1" }];
      return prev.map((l, j) =>
        j === i ? { ...l, quantity: String(Number(l.quantity) + 1) } : l,
      );
    });
    setSearch("");
  };

  const save = async () => {
    if (!fromId) return setError("Choose where the stock comes from");
    if (!toId) return setError("Choose where it's going");
    if (fromId === toId) return setError("Choose two different locations");
    const items = lines
      .filter((l) => Number(l.quantity) > 0)
      .map((l) => ({
        productVariantId: l.variantId,
        quantity: Number(l.quantity),
      }));
    if (lines.length === 0) return setError("Add at least one item");
    if (items.length === 0) return setError("Check the quantities");
    setError(null);
    try {
      const created = isRequest
        ? await requestTransfer.mutateAsync({
            fromLocationId: fromId,
            toLocationId: toId,
            notes: notes.trim() || undefined,
            items,
          })
        : await createTransfer.mutateAsync({
            fromLocationId: fromId,
            toLocationId: toId,
            reference: reference.trim() || undefined,
            notes: notes.trim() || undefined,
            items,
          });
      if (created?.id) {
        router.replace(`/(screens)/inventory/transfers/${created.id}` as any);
      } else {
        router.back();
      }
    } catch (e) {
      setError(
        getApiErrorMessage(e) ??
          (isRequest
            ? "Could not send the request. Try again."
            : "Could not create the transfer. Try again."),
      );
    }
  };

  const muted = (text: string) => <Text style={styles.muted}>{text}</Text>;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <WashHeader title={isRequest ? "Request stock" : "New transfer"} />

        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View>
            <KeyValueRow
              label="From"
              value={nameOf(fromId) ?? muted("Choose")}
              onPress={() => setPicker("from")}
              accessibilityLabel="Choose where the stock comes from"
            />
            <KeyValueRow
              label="To"
              value={nameOf(toId) ?? muted("Choose")}
              onPress={() => setPicker("to")}
              accessibilityLabel="Choose where the stock is going"
              last
            />
          </View>

          {!isRequest && (
            <View style={styles.field}>
              <Text style={styles.label}>Reference (optional)</Text>
              <TextInput
                style={styles.input}
                value={reference}
                onChangeText={setReference}
                placeholder="e.g. TRF-2026-0001"
                placeholderTextColor={Colors.placeholder}
              />
            </View>
          )}
          <View style={styles.field}>
            <Text style={styles.label}>Note (optional)</Text>
            <TextInput
              style={styles.input}
              value={notes}
              onChangeText={setNotes}
              placeholder={
                isRequest
                  ? "What it's for, and when you need it"
                  : "Anything the other location should know"
              }
              placeholderTextColor={Colors.placeholder}
            />
          </View>

          <View style={styles.section}>
            <SectionHeading title={`Items (${lines.length})`} />
            <SearchField
              value={search}
              onChangeText={setSearch}
              placeholder="Search products to add"
            />
            {variantsLoading && search.length > 0 && (
              <ActivityIndicator color={Colors.primary} style={styles.spin} />
            )}
            {search.length > 0 && variants.length > 0 && (
              <View style={styles.results}>
                {variants.slice(0, 8).map((v) => {
                  const label = `${v.productName ?? "Product"} · ${v.title}`;
                  return (
                    <Pressable
                      key={v.id}
                      style={({ pressed }) => [
                        styles.result,
                        pressed && styles.pressed,
                      ]}
                      onPress={() => addVariant(v.id, label)}
                      accessibilityRole="button"
                      accessibilityLabel={`Add ${label}`}
                    >
                      <View style={styles.resultText}>
                        <Text style={styles.resultName} numberOfLines={1}>
                          {label}
                        </Text>
                        {!!v.sku && (
                          <Text style={styles.resultSku}>{v.sku}</Text>
                        )}
                      </View>
                      <Text style={styles.addText}>Add</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {lines.length === 0 ? (
              <Text style={styles.none}>
                {isRequest
                  ? "Search above to add what you need."
                  : "Search above to add what's moving."}
              </Text>
            ) : (
              <View>
                {lines.map((line, i) => (
                  <View
                    key={line.variantId}
                    style={[styles.line, i < lines.length - 1 && styles.divider]}
                  >
                    <Text style={styles.lineName} numberOfLines={2}>
                      {line.label}
                    </Text>
                    <TextInput
                      style={styles.qty}
                      value={line.quantity}
                      onChangeText={(q) =>
                        setLines((prev) =>
                          prev.map((l, j) =>
                            j === i ? { ...l, quantity: q } : l,
                          ),
                        )
                      }
                      keyboardType="number-pad"
                      accessibilityLabel={`Quantity of ${line.label}`}
                    />
                    <Pressable
                      onPress={() =>
                        setLines((prev) => prev.filter((_, j) => j !== i))
                      }
                      hitSlop={8}
                      accessibilityLabel={`Remove ${line.label}`}
                    >
                      <Text style={styles.remove}>Remove</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </KeyboardAwareScrollView>

        <BottomActionBar
          primary={{
            label: isRequest ? "Send request" : "Create transfer",
            onPress: save,
            loading: saving,
          }}
        />

        <OptionSheet
          open={picker === "from"}
          title="From"
          options={(isRequest ? otherOptions : mine).map(locationOption)}
          value={fromId}
          onSelect={(id) => (isRequest ? setOtherId(id) : pickOwn(id))}
          onClose={() => setPicker(null)}
        />
        <OptionSheet
          open={picker === "to"}
          title="To"
          options={(isRequest ? mine : otherOptions).map(locationOption)}
          value={toId}
          onSelect={(id) => (isRequest ? pickOwn(id) : setOtherId(id))}
          onClose={() => setPicker(null)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 20 },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: "500", color: Colors.foregroundMuted },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: Colors.foreground,
  },
  muted: { fontSize: 15, fontWeight: "500", color: Colors.placeholder },
  section: { gap: 8 },
  spin: { marginVertical: 6 },
  results: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    overflow: "hidden",
  },
  result: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 50,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  pressed: { opacity: 0.6 },
  resultText: { flex: 1, minWidth: 0, gap: 2 },
  resultName: { fontSize: 15, color: Colors.foreground },
  resultSku: { fontSize: 13, color: Colors.foregroundMuted },
  addText: { fontSize: 14, fontWeight: "600", color: Colors.primary },
  none: { fontSize: 14, color: Colors.foregroundMuted, paddingVertical: 6 },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  lineName: { flex: 1, minWidth: 0, fontSize: 15, color: Colors.foreground },
  qty: {
    width: 64,
    height: 40,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
  },
  remove: { fontSize: 14, fontWeight: "500", color: Colors.error },
  error: { fontSize: 14, color: Colors.error },
});
