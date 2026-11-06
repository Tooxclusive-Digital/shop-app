import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Button } from "@/shared/ui/button";
import { SkeletonDetailCard } from "@/shared/ui/skeleton";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useGetProduct } from "../hooks/use-products";
import {
  SPEC_GROUPS,
  isKnownSpecGroup,
  useDimensionsImage,
  useProductSpecs,
} from "../hooks/use-product-specs";

type Row = {
  /** Local id, so keys survive reordering and removal. */
  rowId: string;
  group: string;
  /** Typing a group of its own (admin's "Other…"). */
  customGroup: boolean;
  label: string;
  value: string;
  unit: string;
};

let nextRowId = 0;
const newRow = (): Row => ({
  rowId: `new-${nextRowId++}`,
  group: "",
  customGroup: false,
  label: "",
  value: "",
  unit: "",
});

const groupLabel = (row: Row) =>
  row.customGroup
    ? "Other"
    : (SPEC_GROUPS.find((g) => g.value === row.group)?.label ?? "No group");

const signature = (rows: Row[]) =>
  rows
    .map(
      (r) =>
        `${r.group.trim()}|${r.label.trim()}|${r.value.trim()}|${r.unit.trim()}`,
    )
    .join("~");

function ProductSpecsScreenInner({ productId }: { productId: string }) {
  const contentWidth = useContentWidth();
  const { data: product } = useGetProduct(productId);
  const { specs, isLoading, save } = useProductSpecs(productId);
  const diagram = useDimensionsImage(productId);

  const serverRows = useMemo<Row[]>(
    () =>
      specs.map((s) => ({
        rowId: s.id,
        group: s.group ?? "",
        customGroup: !!s.group && !isKnownSpecGroup(s.group),
        label: s.label,
        value: s.value,
        unit: s.unit ?? "",
      })),
    [specs],
  );
  // Null until something changes, so the saved rows show through
  // without copying them into state.
  const [edits, setEdits] = useState<Row[] | null>(null);
  const rows = edits ?? serverRows;
  const dirty = edits !== null && signature(edits) !== signature(serverRows);

  const [groupFor, setGroupFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [diagramError, setDiagramError] = useState<string | null>(null);

  const setRows = (fn: (prev: Row[]) => Row[]) => {
    setError(null);
    setEdits((prev) => fn(prev ?? serverRows));
  };
  const patch = (rowId: string, next: Partial<Row>) =>
    setRows((prev) =>
      prev.map((r) => (r.rowId === rowId ? { ...r, ...next } : r)),
    );
  const move = (index: number, delta: number) =>
    setRows((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });

  const handleSave = async () => {
    // A blank row is just one you added and didn't fill: dropped, not an
    // error. A row with only a label or only a value is.
    const halfFilled = rows.some(
      (r) => !!r.label.trim() !== !!r.value.trim(),
    );
    if (halfFilled) {
      setError("Every spec needs both a label and a value.");
      return;
    }
    const filled = rows.filter((r) => r.label.trim() && r.value.trim());
    try {
      await save.mutateAsync(
        filled.map((r, i) => ({
          group: r.group.trim() || null,
          label: r.label.trim(),
          value: r.value.trim(),
          unit: r.unit.trim() || null,
          position: i + 1,
        })),
      );
      setEdits(null);
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not save the specifications.");
    }
  };

  const uploadDiagram = async () => {
    setDiagramError(null);
    try {
      await diagram.upload.mutateAsync();
    } catch (e: any) {
      setDiagramError(
        getApiErrorMessage(e) ?? e?.message ?? "Could not upload the diagram.",
      );
    }
  };

  const removeDiagram = () =>
    Alert.alert("Remove the diagram?", undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          setDiagramError(null);
          try {
            await diagram.remove.mutateAsync();
          } catch (e: any) {
            setDiagramError(
              getApiErrorMessage(e) ?? "Could not remove the diagram.",
            );
          }
        },
      },
    ]);

  const pickingRow = rows.find((r) => r.rowId === groupFor);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.column, contentWidth]}>
        <WashHeader title="Specifications" />
        <KeyboardAwareScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {!!product?.name && (
            <Text style={styles.productName} numberOfLines={1}>
              {product.name}
            </Text>
          )}

          {isLoading ? (
            <SkeletonDetailCard rows={3} />
          ) : (
            <View style={styles.card}>
              <Text style={styles.intro}>
                Facts a shopper can compare: height, firmness, materials.
                Group related rows together and they show as a block on your
                product page.
              </Text>

              {rows.map((row, index) => (
                <View key={row.rowId} style={styles.row}>
                  <View style={styles.rowTop}>
                    <Pressable
                      style={styles.groupBtn}
                      onPress={() => setGroupFor(row.rowId)}
                      accessibilityLabel={`Group: ${groupLabel(row)}`}
                    >
                      <Text
                        style={[
                          styles.groupText,
                          !row.group && !row.customGroup && styles.muted,
                        ]}
                      >
                        {groupLabel(row)}
                      </Text>
                      <Feather
                        name="chevron-down"
                        size={14}
                        color={Colors.placeholder}
                      />
                    </Pressable>
                    <View style={styles.rowActions}>
                      <Pressable
                        onPress={() => move(index, -1)}
                        disabled={index === 0}
                        hitSlop={6}
                        accessibilityLabel="Move up"
                        style={index === 0 && styles.disabled}
                      >
                        <Feather
                          name="arrow-up"
                          size={16}
                          color={Colors.foregroundMuted}
                        />
                      </Pressable>
                      <Pressable
                        onPress={() => move(index, 1)}
                        disabled={index === rows.length - 1}
                        hitSlop={6}
                        accessibilityLabel="Move down"
                        style={index === rows.length - 1 && styles.disabled}
                      >
                        <Feather
                          name="arrow-down"
                          size={16}
                          color={Colors.foregroundMuted}
                        />
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          setRows((prev) =>
                            prev.filter((r) => r.rowId !== row.rowId),
                          )
                        }
                        hitSlop={6}
                        accessibilityLabel={`Remove ${row.label || "spec"}`}
                      >
                        <Feather name="trash-2" size={16} color={Colors.error} />
                      </Pressable>
                    </View>
                  </View>

                  {row.customGroup && (
                    <TextInput
                      style={styles.input}
                      value={row.group}
                      onChangeText={(t) => patch(row.rowId, { group: t })}
                      placeholder="Group name"
                      placeholderTextColor={Colors.placeholder}
                      maxLength={100}
                    />
                  )}
                  <TextInput
                    style={styles.input}
                    value={row.label}
                    onChangeText={(t) => patch(row.rowId, { label: t })}
                    placeholder="Label, e.g. Width"
                    placeholderTextColor={Colors.placeholder}
                    maxLength={255}
                  />
                  <View style={styles.pair}>
                    <TextInput
                      style={[styles.input, styles.value]}
                      value={row.value}
                      onChangeText={(t) => patch(row.rowId, { value: t })}
                      placeholder="Value, e.g. 150"
                      placeholderTextColor={Colors.placeholder}
                    />
                    <TextInput
                      style={[styles.input, styles.unit]}
                      value={row.unit}
                      onChangeText={(t) => patch(row.rowId, { unit: t })}
                      placeholder="Unit"
                      placeholderTextColor={Colors.placeholder}
                      autoCapitalize="none"
                      maxLength={32}
                    />
                  </View>
                </View>
              ))}

              <Pressable
                style={({ pressed }) => [
                  styles.addBtn,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() => setRows((prev) => [...prev, newRow()])}
              >
                <Feather name="plus" size={16} color={Colors.primary} />
                <Text style={styles.addText}>Add spec</Text>
              </Pressable>

              {error && <Text style={styles.error}>{error}</Text>}

              <Button
                onPress={handleSave}
                loading={save.isPending}
                disabled={!dirty || save.isPending}
              >
                Save specs
              </Button>
            </View>
          )}

          {/* As admin #129: saves as soon as it's uploaded or removed. */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Dimensions diagram</Text>
            <Text style={styles.intro}>
              Shown with the Dimensions on your product page. PNG, JPEG or
              WebP.
            </Text>
            <View style={styles.diagramBox}>
              {diagram.isLoading ? (
                <ActivityIndicator color={Colors.primary} />
              ) : diagram.image ? (
                <Image
                  source={{ uri: diagram.image.url }}
                  style={styles.diagram}
                  resizeMode="contain"
                  accessibilityLabel="Dimensions diagram"
                />
              ) : (
                <Feather name="maximize-2" size={28} color={Colors.border} />
              )}
            </View>
            <View style={styles.diagramActions}>
              <View style={styles.flex}>
                <Button
                  variant="outline"
                  onPress={uploadDiagram}
                  loading={diagram.upload.isPending}
                  disabled={diagram.remove.isPending}
                >
                  {diagram.image ? "Replace diagram" : "Upload diagram"}
                </Button>
              </View>
              {diagram.image && (
                <View style={styles.flex}>
                  <Button
                    variant="outline"
                    onPress={removeDiagram}
                    loading={diagram.remove.isPending}
                    disabled={diagram.upload.isPending}
                  >
                    Remove
                  </Button>
                </View>
              )}
            </View>
            {diagramError && <Text style={styles.error}>{diagramError}</Text>}
          </View>
        </KeyboardAwareScrollView>
      </View>

      {pickingRow && (
        <SheetModal visible onClose={() => setGroupFor(null)} showHandle>
          <Text style={styles.sheetTitle}>Group</Text>
          <Text style={styles.sheetHint}>
            Dimensions show as a size table and Layers as a list; the rest as
            label and value.
          </Text>
          {[
            { value: "", label: "No group" },
            ...SPEC_GROUPS,
            { value: "__other__", label: "Other…" },
          ].map((g) => {
            const selected =
              g.value === "__other__"
                ? pickingRow.customGroup
                : !pickingRow.customGroup && pickingRow.group === g.value;
            return (
              <Pressable
                key={g.value || "none"}
                style={styles.option}
                onPress={() => {
                  patch(
                    pickingRow.rowId,
                    g.value === "__other__"
                      ? {
                          customGroup: true,
                          group: pickingRow.customGroup ? pickingRow.group : "",
                        }
                      : { customGroup: false, group: g.value },
                  );
                  setGroupFor(null);
                }}
              >
                <Text style={styles.optionText}>{g.label}</Text>
                {selected && (
                  <Feather name="check" size={16} color={Colors.primary} />
                )}
              </Pressable>
            );
          })}
        </SheetModal>
      )}
    </SafeAreaView>
  );
}

/**
 * A product's specifications and dimensions diagram, as admin's
 * Specifications section (#129): rows of group / label / value / unit,
 * saved together, and one diagram shown with the Dimensions on the
 * storefront.
 */
export function ProductSpecsScreen({ productId }: { productId: string }) {
  return (
    <PermissionScreenGate anyOf={["products.update"]} name="Specifications">
      <ProductSpecsScreenInner productId={productId} />
    </PermissionScreenGate>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  productName: { fontSize: 13, color: Colors.foregroundMuted },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 12,
  },
  cardTitle: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  intro: { fontSize: 13, color: Colors.foregroundMuted, lineHeight: 18 },
  row: {
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  groupBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
  },
  groupText: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  muted: { color: Colors.placeholder },
  rowActions: { flexDirection: "row", alignItems: "center", gap: 16 },
  disabled: { opacity: 0.3 },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 15,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  pair: { flexDirection: "row", gap: 8 },
  value: { flex: 1, minWidth: 0 },
  unit: { width: 96 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.border,
  },
  addText: { fontSize: 14, fontWeight: "600", color: Colors.primary },
  error: { fontSize: 13, color: Colors.error },
  diagramBox: {
    height: 160,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  diagram: { width: "100%", height: "100%" },
  diagramActions: { flexDirection: "row", gap: 8 },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 4,
  },
  sheetHint: { fontSize: 13, color: Colors.foregroundMuted, marginBottom: 8 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  optionText: { fontSize: 15, color: Colors.foreground },
});
