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
import { useCreateTransfer } from "../hooks/use-transfers";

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
 */
export function NewTransferScreen() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const createTransfer = useCreateTransfer();
  const { data: locations = [] } = useGetStoreLocations(activeStoreId);

  const activeLocations = useMemo(
    () => locations.filter((l) => l.isActive),
    [locations],
  );
  // "From" is only where this person works; "To" can be anywhere.
  const { mine, preferredId } = usePersonLocations(
    activeLocations,
    (l) => l.locationId,
  );
  const defaultFrom =
    mine.find((l) => l.locationId === preferredId)?.locationId ??
    mine[0]?.locationId ??
    "";

  const [fromPicked, setFromPicked] = useState<string | null>(null);
  const fromId = fromPicked ?? defaultFrom;
  const [toId, setToId] = useState("");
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

  const toOptions = activeLocations.filter((l) => l.locationId !== fromId);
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
      const created = await createTransfer.mutateAsync({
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
        getApiErrorMessage(e) ?? "Could not create the transfer. Try again.",
      );
    }
  };

  const muted = (text: string) => <Text style={styles.muted}>{text}</Text>;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <WashHeader title="New transfer" />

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
          <View style={styles.field}>
            <Text style={styles.label}>Note (optional)</Text>
            <TextInput
              style={styles.input}
              value={notes}
              onChangeText={setNotes}
              placeholder="Anything the other location should know"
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
                Search above to add what&apos;s moving.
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
            label: "Create transfer",
            onPress: save,
            loading: createTransfer.isPending,
          }}
        />

        <OptionSheet
          open={picker === "from"}
          title="From"
          options={mine.map(locationOption)}
          value={fromId}
          onSelect={(id) => {
            setFromPicked(id);
            // A destination can't also be the origin.
            if (id === toId) setToId("");
          }}
          onClose={() => setPicker(null)}
        />
        <OptionSheet
          open={picker === "to"}
          title="To"
          options={toOptions.map(locationOption)}
          value={toId}
          onSelect={setToId}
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
