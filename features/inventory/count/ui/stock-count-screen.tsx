import { usePersonLocations } from "@/shared/hooks/use-person-locations";
import { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  FlatList,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { DropdownButton } from "@/shared/ui/dropdown-button";
import { EmptyState } from "@/shared/ui/empty-state";
import { useContentWidth } from "@/shared/ui/content-container";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { BarcodeScannerSheet } from "@/features/products/ui/barcode-scanner-sheet";
import {
  useGetStoreLocations,
  useGetInventoryOverview,
  useAdjustInventory,
  useCountNow,
} from "@/features/inventory/core/hooks/use-inventory";
import { useCountSession, type CountMode } from "../hooks/use-count-session";

/**
 * Counting stock with a scanner.
 *
 * Two jobs that scan identically and differ only in what the numbers
 * mean when committed:
 *
 *  - Receiving: a delivery arrives with barcodes on it. Each scan is one
 *    more unit, and committing adds the counted figure to what is
 *    already on the shelf.
 *  - Tally: checking the shelf against the database. Committing sets the
 *    counted figure, so the variance shown before you confirm is the
 *    whole point.
 *
 * Nothing reaches the server until Confirm. A manager scans a pallet,
 * reads back what the screen says, and then commits it — or cancels and
 * starts again, which would be impossible if each scan had already been
 * written.
 */
export function StockCountScreen() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();

  const [mode, setMode] = useState<CountMode>("receiving");
  const [locationId, setLocationId] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [committing, setCommitting] = useState(false);

  const { data: locations = [] } = useGetStoreLocations(activeStoreId);
  const storeActiveLocations = useMemo(
    () => locations.filter((l) => l.isActive !== false),
    [locations],
  );
  // Counting changes stock: only where this person works, starting where
  // they're working now (docs/location-access).
  const { mine: activeLocations, preferredId } = usePersonLocations(
    storeActiveLocations,
    (l) => l.locationId,
  );
  const effectiveLocationId =
    (activeLocations.some((l) => l.locationId === locationId)
      ? locationId
      : null) ??
    preferredId ??
    null;

  // The whole location, unfiltered: a scan has to resolve against every
  // variant there, not a searched subset.
  const { data: rows = [] } = useGetInventoryOverview(
    activeStoreId && effectiveLocationId
      ? {
          storeId: activeStoreId,
          locationId: effectiveLocationId,
          limit: 1000,
          offset: 0,
        }
      : null,
  );

  const session = useCountSession();
  const adjust = useAdjustInventory();
  const countNow = useCountNow();

  const handleScanned = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      if (!trimmed) return;

      const row = rows.find(
        (r) => r.barcode === trimmed || r.sku === trimmed,
      );
      if (!row) {
        Alert.alert(
          "Not recognised",
          `Nothing at this location matches "${trimmed}".`,
        );
        return;
      }

      session.add({
        variantId: row.variantId,
        barcode: trimmed,
        productName: row.productName,
        variantTitle: row.variantTitle,
        sku: row.sku,
        // On hand, held-for-order units included: they're on the shelf,
        // and on hand is what the count replaces.
        systemQty: row.onHand,
      });
    },
    [rows, session],
  );

  const commit = async () => {
    if (!effectiveLocationId || session.lines.length === 0) return;
    setCommitting(true);
    try {
      let reference: string | null = null;
      if (mode === "receiving") {
        for (const line of session.lines) {
          // A delivery adds to what is there; the counted figure is the
          // delta, not the new total.
          await adjust.mutateAsync({
            productVariantId: line.variantId,
            locationId: effectiveLocationId,
            delta: line.counted,
            reason: "received",
          });
        }
      } else {
        // One stock count, applied all at once: every item or none.
        const done = await countNow.mutateAsync({
          locationId: effectiveLocationId,
          lines: session.lines.map((l) => ({
            productVariantId: l.variantId,
            counted: l.counted,
          })),
        });
        reference = done?.reference ?? null;
      }
      session.clear();
      Alert.alert(
        mode === "receiving" ? "Stock received" : "Count applied",
        mode === "receiving"
          ? "The counted units have been added."
          : `Stock levels now match what you counted.${reference ? ` Saved as ${reference}.` : ""}`,
        [{ text: "Done", onPress: () => router.back() }],
      );
    } catch (e: any) {
      Alert.alert(
        "Couldn't finish",
        getApiErrorMessage(e) ??
          "Something went wrong. Nothing else was changed.",
      );
    } finally {
      setCommitting(false);
    }
  };

  const confirmCommit = () => {
    const { lineCount, units, mismatched } = session.totals;
    Alert.alert(
      mode === "receiving" ? "Add this stock?" : "Apply this count?",
      mode === "receiving"
        ? `${units} unit${units === 1 ? "" : "s"} across ${lineCount} item${lineCount === 1 ? "" : "s"} will be added.`
        : `${lineCount} item${lineCount === 1 ? "" : "s"} will be set to the counted figure` +
          (mismatched > 0
            ? `, ${mismatched} of which differ from the system.`
            : "."),
      [
        { text: "Go back", style: "cancel" },
        { text: "Confirm", onPress: commit },
      ],
    );
  };

  const confirmCancel = () => {
    if (session.lines.length === 0) {
      router.back();
      return;
    }
    Alert.alert(
      "Discard this count?",
      "Everything scanned so far will be lost.",
      [
        { text: "Keep counting", style: "cancel" },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            session.clear();
            router.back();
          },
        },
      ],
    );
  };

  const isTally = mode === "tally";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Count stock" onBack={confirmCancel} />

        <View style={styles.controls}>
          <SegmentedTabs<CountMode>
            variant="segmented"
            tabs={[
              { label: "Receiving", value: "receiving" },
              { label: "Tally", value: "tally" },
            ]}
            value={mode}
            onChange={(next) => {
              // The numbers mean different things per mode, so switching
              // mid-count would silently reinterpret them.
              if (session.lines.length === 0) {
                setMode(next);
                return;
              }
              Alert.alert(
                "Switch mode?",
                "The count so far will be cleared — receiving adds units, a tally replaces them.",
                [
                  { text: "Stay", style: "cancel" },
                  {
                    text: "Switch",
                    style: "destructive",
                    onPress: () => {
                      session.clear();
                      setMode(next);
                    },
                  },
                ],
              );
            }}
          />

          {activeLocations.length > 1 && (
            <DropdownButton
              label="Location"
              value={effectiveLocationId ?? ""}
              options={activeLocations.map((l) => ({
                label: l.name,
                value: l.locationId,
              }))}
              onChange={(next) => {
                if (session.lines.length === 0) {
                  setLocationId(next);
                  return;
                }
                Alert.alert(
                  "Change location?",
                  "The count so far belongs to the current location and will be cleared.",
                  [
                    { text: "Stay", style: "cancel" },
                    {
                      text: "Change",
                      style: "destructive",
                      onPress: () => {
                        session.clear();
                        setLocationId(next);
                      },
                    },
                  ],
                );
              }}
              icon="map-pin"
            />
          )}
        </View>

        <Text style={styles.hint}>
          {isTally
            ? "Scan what is on the shelf. Stock is set to the counted figure."
            : "Scan each item as it arrives. Counted units are added to stock."}
        </Text>

        {session.lines.length === 0 ? (
          <EmptyState
            title="Nothing counted yet"
            description={
              isTally
                ? "Scan a barcode to start checking this location against the system."
                : "Scan a barcode to start counting the delivery in."
            }
            icon="check-square"
            primaryAction={{
              label: "Scan barcode",
              onPress: () => setScannerOpen(true),
            }}
          />
        ) : (
          <FlatList
            data={session.lines}
            keyExtractor={(l) => l.variantId}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const diff =
                item.systemQty == null ? null : item.counted - item.systemQty;
              return (
                <View style={styles.row}>
                  <View style={styles.rowMain}>
                    <Text style={styles.rowName} numberOfLines={1}>
                      {item.productName}
                    </Text>
                    {!!item.variantTitle && (
                      <Text style={styles.rowVariant} numberOfLines={1}>
                        {item.variantTitle}
                      </Text>
                    )}
                    {/* Only a tally cares what the system thinks — in
                        receiving the shelf figure is about to change. */}
                    {isTally && item.systemQty != null && (
                      <Text
                        style={[
                          styles.rowDiff,
                          diff === 0
                            ? styles.rowDiffMatch
                            : styles.rowDiffMismatch,
                        ]}
                      >
                        {diff === 0
                          ? `Matches system (${item.systemQty})`
                          : `System ${item.systemQty} · ${diff! > 0 ? "+" : ""}${diff}`}
                      </Text>
                    )}
                  </View>

                  <TextInput
                    style={styles.qtyInput}
                    value={String(item.counted)}
                    onChangeText={(v) =>
                      session.setCounted(item.variantId, Number(v) || 0)
                    }
                    keyboardType="number-pad"
                    selectTextOnFocus
                    accessibilityLabel={`Counted quantity for ${item.productName}`}
                  />

                  <Pressable
                    onPress={() => session.remove(item.variantId)}
                    hitSlop={10}
                    style={styles.removeBtn}
                  >
                    <Feather name="x" size={16} color={Colors.placeholder} />
                  </Pressable>
                </View>
              );
            }}
          />
        )}

        {session.lines.length > 0 && (
          <View style={styles.footer}>
            <Text style={styles.totals}>
              {session.totals.lineCount} item
              {session.totals.lineCount === 1 ? "" : "s"} ·{" "}
              {session.totals.units} unit
              {session.totals.units === 1 ? "" : "s"}
              {isTally && session.totals.mismatched > 0
                ? ` · ${session.totals.mismatched} differ`
                : ""}
            </Text>

            <View style={styles.footerActions}>
              <Button
                variant="outline"
                fullWidth={false}
                onPress={() => setScannerOpen(true)}
                disabled={committing}
              >
                Scan more
              </Button>
              <Button
                fullWidth={false}
                onPress={confirmCommit}
                loading={committing}
              >
                {isTally ? "Apply count" : "Add to stock"}
              </Button>
            </View>
          </View>
        )}
      </View>

      {committing && (
        <View style={styles.blocking}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      )}

      <BarcodeScannerSheet
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={handleScanned}
        title={isTally ? "Scan to count" : "Scan to receive"}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  controls: { paddingHorizontal: 16, paddingBottom: 10, gap: 10 },
  hint: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    fontSize: 12,
    color: Colors.foregroundMuted,
  },
  listContent: { paddingHorizontal: 16, paddingBottom: 24, gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rowMain: { flex: 1, gap: 1 },
  rowName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowVariant: { fontSize: 12, color: Colors.foregroundMuted },
  rowDiff: { fontSize: 11, marginTop: 2 },
  rowDiffMatch: { color: Colors.success },
  rowDiffMismatch: { color: Colors.warning },
  qtyInput: {
    width: 64,
    height: 40,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  removeBtn: { padding: 4 },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    gap: 10,
  },
  totals: { fontSize: 13, color: Colors.foregroundMuted },
  footerActions: { flexDirection: "row", gap: 8 },
  blocking: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.15)",
  },
});
