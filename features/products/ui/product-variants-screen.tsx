import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  FlatList,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useCallback, useMemo } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import {
  useGetProductOptions,
  useCreateOption,
  useCreateOptionValue,
  useDeleteOption,
  useDeleteOptionValue,
  useGenerateVariants,
} from "../hooks/use-product-options";
import {
  useGetProductVariants,
  useDeleteVariant,
  useUpdateVariant,
} from "../hooks/use-product-variants";
import { VariantSheet } from "./variant-sheet";
import { BulkAssignImageSheet } from "./bulk-assign-image-sheet";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import type { ProductVariant, ProductOption } from "../types/product.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { QuickField } from "./variant-quick-edit";
import { useColors } from "@/features/products/colors/hooks/use-colors";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

/** Quick picks, not a limit: an option can be named anything (Shade,
 * Length, Scent), as admin #98, and the storefront shows that name. */
const OPTION_PRESETS = ["Color", "Size", "Material", "Style", "Type"];
const CUSTOM_OPTION = "__custom__";
const MAX_OPTION_NAME = 30;

const norm = (s?: string | null) => (s ?? "").trim().toLowerCase();

const PLAIN_PRESETS = new Set(["size", "material", "style", "type"]);

/** Whether an option's values can be colours from the palette: colour
 * itself, and any option the merchant named (a Shade, a Finish), as
 * admin's optionUsesPalette. The plain presets stay text. */
const optionUsesPalette = (name?: string | null) => {
  const n = norm(name);
  if (/colou?r/.test(n)) return true;
  return n.length > 0 && !PLAIN_PRESETS.has(n);
};

const VALUE_PLACEHOLDER_BY_OPTION: Record<string, string> = {
  color: "e.g. Red, Blue, Black",
  colour: "e.g. Red, Blue, Black",
  size: "e.g. S, M, L, XL",
  material: "e.g. Cotton, Silk, Wool",
  style: "e.g. Classic, Modern, Slim Fit",
  type: "e.g. Standard, Premium, Deluxe",
};

function valuePlaceholderFor(optionName: string) {
  return VALUE_PLACEHOLDER_BY_OPTION[norm(optionName)] ?? "e.g. Value 1, Value 2";
}

type OptionCardProps = {
  option: ProductOption;
  onDeleteOption: () => void;
  onDeleteValue: (valueId: string) => void;
  onAddValue: (optionId: string, value: string) => Promise<void>;
  isLoading: boolean;
};

function OptionCard({
  option,
  onDeleteOption,
  onDeleteValue,
  onAddValue,
  isLoading,
}: OptionCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [newValue, setNewValue] = useState("");
  const [adding, setAdding] = useState(false);

  // Colour, and options the merchant named themselves, get swatches, and
  // only where the palette knows the name: a typed "Sage" that matches
  // shows its colour, one that doesn't stays plain text.
  const isColourOption = optionUsesPalette(option.name);
  const { data: palette = [] } = useColors();
  const paletteByName = useMemo(
    () =>
      new Map(palette.map((c) => [c.name.trim().toLowerCase(), c.hex])),
    [palette],
  );

  // Comma-separated input ("L, M, XL") creates one value per entry,
  // matching admin web — this previously created a single value literally
  // named "L, M, XL" instead of three separate ones.
  const handleAdd = async () => {
    const values = newValue
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
    if (!values.length) return;

    setAdding(true);
    try {
      for (const value of values) {
        await onAddValue(option.id, value);
      }
      setNewValue("");
    } finally {
      setAdding(false);
    }
  };

  return (
    <View style={optStyles.card}>
      <Pressable
        style={optStyles.header}
        onPress={() => setExpanded((p) => !p)}
      >
        <View style={optStyles.headerLeft}>
          <Text style={optStyles.optionName}>{option.name}</Text>
          <Text style={optStyles.valueCount}>
            {option.values?.length ?? 0} values
          </Text>
        </View>
        <View style={optStyles.headerRight}>
          <Pressable
            onPress={onDeleteOption}
            hitSlop={8}
            style={({ pressed }) => [
              optStyles.deleteBtn,
              pressed && { opacity: 0.6 },
            ]}
          >
            <Feather name="trash-2" size={16} color={Colors.error} />
          </Pressable>
          <Feather
            name={expanded ? "chevron-up" : "chevron-down"}
            size={16}
            color={Colors.placeholder}
          />
        </View>
      </Pressable>

      {expanded && (
        <View style={optStyles.body}>
          {/* Values */}
          <View style={optStyles.valuesWrap}>
            {(option.values ?? []).length === 0 ? (
              <Text style={optStyles.noValues}>No values yet</Text>
            ) : (
              <View style={optStyles.chips}>
                {option.values.map((v) => (
                  <View key={v.id} style={optStyles.chip}>
                    {/* A swatch where the palette knows the name. Reading
                        "Sage" tells a merchant far less than seeing it,
                        and the match is by name because that is what the
                        option value stores. */}
                    {isColourOption ? (
                      <View
                        style={[
                          optStyles.chipSwatch,
                          {
                            backgroundColor:
                              paletteByName.get(v.value.trim().toLowerCase()) ??
                              Colors.border,
                          },
                        ]}
                      />
                    ) : null}
                    <Text style={optStyles.chipText}>{v.value}</Text>
                    <Pressable onPress={() => onDeleteValue(v.id)} hitSlop={6}>
                      <Feather name="x" size={12} color={Colors.placeholder} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Add value input */}
          <View style={optStyles.addRow}>
            <TextInput
              style={optStyles.addInput}
              value={newValue}
              onChangeText={setNewValue}
              placeholder={valuePlaceholderFor(option.name)}
              placeholderTextColor={Colors.placeholder}
              onSubmitEditing={handleAdd}
              returnKeyType="done"
            />
            <Pressable
              style={({ pressed }) => [
                optStyles.addBtn,
                pressed && { opacity: 0.7 },
              ]}
              onPress={handleAdd}
              disabled={isLoading || adding || !newValue.trim()}
            >
              {adding ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Feather name="plus" size={18} color={Colors.primary} />
              )}
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const optStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    marginBottom: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
  },
  headerLeft: { flex: 1, gap: 2 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 12 },
  optionName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  valueCount: { fontSize: 11, color: Colors.placeholder },
  deleteBtn: { padding: 2 },
  body: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  valuesWrap: { minHeight: 24 },
  noValues: { fontSize: 12, color: Colors.placeholder },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: Colors.primaryLight,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipSwatch: {
    width: 12,
    height: 12,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipText: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  addRow: { flexDirection: "row", gap: 8 },
  addInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
});

/**
 * The variant's name, with the grouping option first.
 *
 * The raw slots are in whatever order the merchant defined them, so a
 * product with Colour in option1 and Size in option2 read "Sage · Grand
 * King" while sitting under a "Grand King" heading — the group's own
 * value trailing behind the thing that varies within it. Leading with it
 * matches the heading and puts what actually differs where the eye scans.
 */
function variantLabel(v: ProductVariant, groupIndex = -1) {
  const slots = [v.option1, v.option2, v.option3];
  const lead = groupIndex >= 0 ? slots[groupIndex] : null;

  const parts = lead
    ? [lead, ...slots.filter((_, i) => i !== groupIndex)].filter(Boolean)
    : slots.filter(Boolean);

  return parts.length ? parts.join(" · ") : (v.title ?? "Default");
}

type Props = { productId: string };

export function ProductVariantsScreen({ productId }: Props) {
  const contentWidth = useContentWidth();
  const { money } = useFormatMoney();
  const updateVariant = useUpdateVariant(productId);

  // The store's currency symbol, taken off a formatted zero — the app's
  // useFormatMoney has no symbol() of its own, and adding one to a shared
  // hook for a single prefix is more surface than this needs.
  const currencySymbol = useMemo(
    () => money(0).replace(/[\d.,\s]/g, ""),
    [money],
  );
  const {
    data: options = [],
    isLoading: optionsLoading,
    refetch: refetchOptions,
  } = useGetProductOptions(productId);
  const {
    data: variants = [],
    isLoading: variantsLoading,
    refetch: refetchVariants,
  } = useGetProductVariants(productId);

  const createOption = useCreateOption(productId);
  const createOptionValue = useCreateOptionValue(productId);
  const deleteOption = useDeleteOption(productId);
  const deleteOptionValue = useDeleteOptionValue(productId);
  const generateVariants = useGenerateVariants(productId);
  const deleteVariant = useDeleteVariant(productId);

  const [selectedPreset, setSelectedPreset] = useState("Size");
  const [customName, setCustomName] = useState("");
  const isCustom = selectedPreset === CUSTOM_OPTION;
  const newOptionName = isCustom ? customName.trim() : selectedPreset;
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(
    null,
  );
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"options" | "variants">("options");
  const [bulkAssignFor, setBulkAssignFor] = useState<string | null>(null);
  // Which variant has its quick-edit fields open. One at a time: several
  // expanded rows turn the list back into the wall of inputs this is
  // meant to avoid.
  const [quickEditId, setQuickEditId] = useState<string | null>(null);

  // Bulk-assign works on whichever option is actually named Color/Colour
  // (independent of which position it's in) — that's the axis a shared
  // photo makes sense for, unlike Size/Material/etc. Matches admin web.
  const sortedOptions = [...options].sort((a, b) => a.position - b.position);

  // Grouped by Size where there is one — "Grand King" as a heading with
  // every colour under it — falling back to whichever option sits in the
  // last slot the variants vary by. Matches the admin, so a merchant
  // sees the same order on both.
  const sizeOption = useMemo(
    () => sortedOptions.find((o) => norm(o.name).includes("size")),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [options],
  );

  const groupOptionIndex = sizeOption
    ? sortedOptions.findIndex((o) => o.id === sizeOption.id)
    : Math.min(sortedOptions.length, 3) - 1;

  const getGroupValue = (v: ProductVariant) =>
    [v.option1, v.option2, v.option3][groupOptionIndex] ?? "";

  const getRowSortValue = (v: ProductVariant) => {
    const parts = [v.option1, v.option2, v.option3];
    parts.splice(groupOptionIndex, 1);
    return parts.filter(Boolean).join(" - ");
  };

  /**
   * The merchant's own ordering, taken from each option value's position.
   *
   * Sorting the strings instead put "10" before "6" — character by
   * character, "1" < "6" — and alphabetised S/M/L/XL into L/M/S/XL,
   * destroying an order the merchant set deliberately. Anything with no
   * recorded position sorts last, then alphabetically with numeric
   * collation so "6" still precedes "10".
   */
  const valueRank = useMemo(() => {
    const rank = new Map<string, number>();
    for (const opt of sortedOptions) {
      for (const val of opt.values ?? []) {
        rank.set(`${opt.name}::${norm(val.value)}`, val.position ?? 0);
      }
    }
    return rank;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options]);

  const rankOf = (optionName: string | undefined, value: string) =>
    optionName
      ? (valueRank.get(`${optionName}::${norm(value)}`) ??
        Number.MAX_SAFE_INTEGER)
      : Number.MAX_SAFE_INTEGER;

  // One list, ordered by the grouping option then by what varies within
  // it — every Grand King together, colours in the merchant's own order
  // beneath. Unsorted, the variants arrived in whatever order the
  // generator produced them, which reads as scattered.
  const sortedVariants = useMemo(() => {
    const slotName = (i: number) => sortedOptions[i]?.name;
    const otherIndex = sortedOptions.findIndex(
      (_, i) => i !== groupOptionIndex,
    );
    const compare = (a: string, b: string) =>
      a.localeCompare(b, undefined, { numeric: true });

    return [...variants].sort((x, y) => {
      const gx = getGroupValue(x) || "";
      const gy = getGroupValue(y) || "";
      const byRank =
        rankOf(slotName(groupOptionIndex), gx) -
        rankOf(slotName(groupOptionIndex), gy);
      if (byRank !== 0) return byRank;
      if (gx !== gy) return compare(gx, gy);

      const rx = getRowSortValue(x);
      const ry = getRowSortValue(y);
      const byRowRank =
        rankOf(slotName(otherIndex), rx) - rankOf(slotName(otherIndex), ry);
      if (byRowRank !== 0) return byRowRank;
      return compare(rx, ry);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variants, groupOptionIndex, options, valueRank]);
  const colorOption = sortedOptions.find((o) => norm(o.name).includes("colo"));
  const colorOptionIndex = colorOption
    ? sortedOptions.findIndex((o) => o.id === colorOption.id)
    : -1;

  const colorValues =
    colorOptionIndex === -1
      ? []
      : Array.from(
          new Set(
            variants
              .map((v) =>
                (colorOptionIndex === 0
                  ? v.option1
                  : colorOptionIndex === 1
                    ? v.option2
                    : v.option3
                )?.trim(),
              )
              .filter((v): v is string => Boolean(v)),
          ),
        ).sort((a, b) => a.localeCompare(b));

  const handleAddOption = async () => {
    if (!newOptionName) {
      Alert.alert("Name the option", "For example Shade, Length or Scent.");
      return;
    }
    const alreadyExists = options.some(
      (o) => norm(o.name) === norm(newOptionName),
    );
    if (alreadyExists) {
      Alert.alert(
        "Already added",
        `Option "${newOptionName}" already exists.`,
      );
      return;
    }
    await createOption.mutateAsync({ name: newOptionName });
    setCustomName("");
  };

  const handleAddValue = async (optionId: string, value: string) => {
    await createOptionValue.mutateAsync({ optionId, value });
  };

  const handleDeleteOption = (optionId: string, name: string) => {
    Alert.alert("Delete option", `Delete "${name}" and all its values?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteOption.mutate(optionId),
      },
    ]);
  };

  const handleDeleteValue = (valueId: string) => {
    Alert.alert("Delete value", "Remove this value?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteOptionValue.mutate(valueId),
      },
    ]);
  };

  const handleGenerate = async () => {
    const hasValues = options.some((o) => (o.values?.length ?? 0) > 0);
    if (!hasValues) {
      Alert.alert("No values", "Add at least one option with values first.");
      return;
    }
    setGenerateError(null);
    setGenerating(true);
    try {
      await generateVariants.mutateAsync();
      setActiveTab("variants");
    } catch (e: any) {
      setGenerateError(getApiErrorMessage(e) ?? "Could not generate variants — please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteVariant = (v: ProductVariant) => {
    Alert.alert("Delete variant", `Delete "${variantLabel(v, groupOptionIndex)}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteVariant.mutate(v.id),
      },
    ]);
  };

  const onRefresh = useCallback(async () => {
    await Promise.all([refetchOptions(), refetchVariants()]);
  }, [refetchOptions, refetchVariants]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader title="Options & Variants" />


      {/* Tab bar */}
      <View style={styles.chipsWrap}>
        <SegmentedTabs
          tabs={[
            { label: "Options", value: "options", count: options.length },
            { label: "Variants", value: "variants", count: variants.length },
          ]}
          value={activeTab}
          onChange={setActiveTab}
        />
      </View>

      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {activeTab === "options" ? (
          <>
            {optionsLoading ? (
              <SkeletonList
                count={2}
                RowComponent={() => <SkeletonListRow lines={2} />}
              />
            ) : (
              <>
                {/* Add option */}
                <View style={styles.addOptionCard}>
                  <Text style={styles.addOptionTitle}>Add Option</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.presetRow}>
                      {[...OPTION_PRESETS, CUSTOM_OPTION].map((p) => (
                        <Pressable
                          key={p}
                          style={[
                            styles.presetChip,
                            selectedPreset === p && styles.presetChipActive,
                          ]}
                          onPress={() => setSelectedPreset(p)}
                        >
                          <Text
                            style={[
                              styles.presetText,
                              selectedPreset === p && styles.presetTextActive,
                            ]}
                          >
                            {p === CUSTOM_OPTION ? "Custom…" : p}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </ScrollView>
                  {isCustom && (
                    <TextInput
                      style={styles.customNameInput}
                      value={customName}
                      onChangeText={setCustomName}
                      placeholder="Option name, e.g. Shade"
                      placeholderTextColor={Colors.placeholder}
                      maxLength={MAX_OPTION_NAME}
                      autoFocus
                      returnKeyType="done"
                      onSubmitEditing={handleAddOption}
                    />
                  )}
                  <Pressable
                    style={({ pressed }) => [
                      styles.addOptionBtn,
                      pressed && { opacity: 0.8 },
                    ]}
                    onPress={handleAddOption}
                    disabled={createOption.isPending}
                  >
                    {createOption.isPending ? (
                      <ActivityIndicator size="small" color={Colors.primary} />
                    ) : (
                      <Feather
                        name="plus-circle"
                        size={18}
                        color={Colors.primary}
                      />
                    )}
                    <Text style={styles.addOptionBtnText}>
                      Add {newOptionName || "option"}
                    </Text>
                  </Pressable>
                </View>

                {/* Generate variants */}
                {options.length > 0 && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.generateBtn,
                      pressed && { opacity: 0.85 },
                    ]}
                    onPress={handleGenerate}
                    disabled={generating}
                  >
                    {generating ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Feather name="git-branch" size={18} color="#fff" />
                    )}
                    <Text style={styles.generateBtnText}>
                      {generating ? "Generating…" : "Generate Variants"}
                    </Text>
                  </Pressable>
                )}

                {generateError && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{generateError}</Text>
                  </View>
                )}

                {options.length > 0 ? (
                  <Text style={styles.existingHeading}>Your options</Text>
                ) : null}

                {options.map((opt) => (
                  <OptionCard
                    key={opt.id}
                    option={opt}
                    onDeleteOption={() => handleDeleteOption(opt.id, opt.name)}
                    onDeleteValue={(vId) => handleDeleteValue(vId)}
                    onAddValue={handleAddValue}
                    isLoading={createOptionValue.isPending}
                  />
                ))}

              </>
            )}
          </>
        ) : (
          <>
            {variantsLoading ? (
              <SkeletonList
                count={4}
                RowComponent={() => <SkeletonListRow lines={2} />}
              />
            ) : variants.length === 0 ? (
              <EmptyState
                icon="layers"
                title="No variants yet"
                description='Add options and tap "Generate Variants" to create them.'
                primaryAction={{
                  label: "Go to Options",
                  onPress: () => setActiveTab("options"),
                }}
              />
            ) : (
              <>
                {colorValues.length > 0 && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.bulkAssignBtn,
                      pressed && { opacity: 0.85 },
                    ]}
                    onPress={() => setBulkAssignFor(colorValues[0])}
                  >
                    <Feather name="image" size={16} color={Colors.primary} />
                    <Text style={styles.bulkAssignBtnText}>
                      Assign Photo to Colour
                    </Text>
                  </Pressable>
                )}

              <View style={styles.variantsList}>
                {sortedVariants.map((v, index) => (
                  <View key={`${v.id}-${index}`} style={styles.variantBlock}>
                  <View style={styles.variantRow}>
                    <View style={styles.variantInfo}>
                      <Text style={styles.variantLabel}>
                        {variantLabel(v, groupOptionIndex)}
                      </Text>
                      <Text style={styles.variantMeta}>
                        {/* No SKU: it is a generated code a merchant
                            never reads on a list, and it crowded out the
                            numbers they do. Still on the edit sheet. */}
                        {money(v.regularPrice ?? 0)} · Stock:{" "}
                        {v.inventory?.stockQuantity ?? 0}
                        {v.weight != null ? ` · ${Number(v.weight)} kg` : ""}
                      </Text>
                      {/* Cost is the number a merchant checks against the
                          price, so it reads on the row rather than only
                          inside the edit sheet. Absent, not zero, when it
                          has never been set. */}
                      {v.costPrice != null ? (
                        <Text style={styles.variantCost}>
                          Cost {money(v.costPrice)}
                          {(() => {
                            const price = Number(
                              v.salePrice ?? v.regularPrice ?? 0,
                            );
                            const cost = Number(v.costPrice);
                            if (!Number.isFinite(price) || price <= 0)
                              return null;
                            const pct = ((price - cost) / price) * 100;
                            return ` · ${pct.toFixed(0)}% margin`;
                          })()}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.variantActions}>
                      {/* Opens the numbers in place. The full form is
                          still a tap away for SKU, image and dimensions —
                          this is for the five figures a merchant changes
                          repeatedly. */}
                      <Pressable
                        onPress={() =>
                          setQuickEditId((cur) => (cur === v.id ? null : v.id))
                        }
                        style={({ pressed }) => [
                          styles.editBtn,
                          pressed && { opacity: 0.7 },
                        ]}
                        accessibilityLabel={`Quick edit ${variantLabel(v, groupOptionIndex)}`}
                      >
                        <Feather
                          name={quickEditId === v.id ? "chevron-up" : "sliders"}
                          size={16}
                          color={Colors.primary}
                        />
                      </Pressable>
                      <Pressable
                        onPress={() => setEditingVariant(v)}
                        style={({ pressed }) => [
                          styles.editBtn,
                          pressed && { opacity: 0.7 },
                        ]}
                        accessibilityLabel={`Edit ${variantLabel(v, groupOptionIndex)}`}
                      >
                        <Feather
                          name="edit-2"
                          size={16}
                          color={Colors.primary}
                        />
                      </Pressable>
                      <Pressable
                        onPress={() => handleDeleteVariant(v)}
                        style={({ pressed }) => [
                          styles.deleteVarBtn,
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <Feather
                          name="trash-2"
                          size={16}
                          color={Colors.error}
                        />
                      </Pressable>
                    </View>
                  </View>

                  {quickEditId === v.id ? (
                    <View style={styles.quickEdit}>
                      <View style={styles.quickRow}>
                        <QuickField
                          label="Price"
                          value={v.regularPrice}
                          prefix={currencySymbol}
                          onSave={(next) =>
                            updateVariant.mutateAsync({
                              variantId: v.id,
                              payload: { regularPrice: next ?? "0" },
                            })
                          }
                        />
                        <QuickField
                          label="Sale"
                          value={v.salePrice}
                          prefix={currencySymbol}
                          onSave={(next) =>
                            updateVariant.mutateAsync({
                              variantId: v.id,
                              payload: {
                                salePrice: next,
                                removeSalePrice: next === null,
                              },
                            })
                          }
                        />
                        {/* As admin #143: delivery options priced by
                            weight add up the cart's weight, and a variant
                            with none counts as 0 kg. Number() drops the
                            column's trailing zeros, so 1.500 reads 1.5. */}
                        <QuickField
                          label="Weight"
                          value={v.weight == null ? null : Number(v.weight)}
                          suffix="kg"
                          onSave={(next) =>
                            updateVariant.mutateAsync({
                              variantId: v.id,
                              payload: { weight: next },
                            })
                          }
                        />
                      </View>

                      <View style={styles.quickRow}>
                        <QuickField
                          label="Cost"
                          value={v.costPrice}
                          prefix={currencySymbol}
                          onSave={(next) =>
                            updateVariant.mutateAsync({
                              variantId: v.id,
                              payload: { costPrice: next },
                            })
                          }
                        />
                        <QuickField
                          label="Stock"
                          value={v.inventory?.stockQuantity}
                          keyboardType="number-pad"
                          onSave={(next) =>
                            updateVariant.mutateAsync({
                              variantId: v.id,
                              payload: { stockQuantity: next ?? "0" },
                            })
                          }
                        />
                        <QuickField
                          label="Low stock"
                          value={v.inventory?.lowStockThreshold}
                          keyboardType="number-pad"
                          onSave={(next) =>
                            updateVariant.mutateAsync({
                              variantId: v.id,
                              payload: { lowStockThreshold: next },
                            })
                          }
                        />
                      </View>
                    </View>
                  ) : null}
                  </View>
                ))}
              </View>
              </>
            )}
          </>
        )}

        <View style={{ height: 40 }} />
      </KeyboardAwareScrollView>

      {/* Keyed and mounted per variant, like BulkAssignImageSheet below:
          the sheet seeds fourteen fields from `variant`, and remounting
          is what makes that a fresh read rather than a sync that could
          land on top of something already typed. */}
      {editingVariant && (
        <VariantSheet
          key={editingVariant.id}
          open
          onClose={() => setEditingVariant(null)}
          variant={editingVariant}
          productId={productId}
        />
      )}

      <BulkAssignImageSheet
        key={bulkAssignFor ?? "none"}
        open={Boolean(bulkAssignFor)}
        onClose={() => setBulkAssignFor(null)}
        productId={productId}
        variants={variants}
        colorOptionIndex={colorOptionIndex}
        colorValues={colorValues}
        initialColorValue={bulkAssignFor}
      />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  chipsWrap: { marginTop: 12, paddingHorizontal: 16 },
  scroll: { flex: 1 },
  content: { padding: 16 },
  addOptionCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 12,
    marginBottom: 10,
  },
  addOptionTitle: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  presetRow: { flexDirection: "row", gap: 8 },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  presetText: { fontSize: 13, fontWeight: "600", color: Colors.placeholder },
  presetTextActive: { color: Colors.primary },
  customNameInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 15,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
  addOptionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  addOptionBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  existingHeading: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.foregroundMuted,
    marginTop: 28,
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  generateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 4,
  },
  generateBtnText: { fontSize: 15, fontWeight: "600", color: "#fff" },
  bulkAssignBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    paddingVertical: 12,
    marginBottom: 12,
  },
  bulkAssignBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  errorBox: {
    marginTop: 10,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  variantsList: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  variantRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  variantInfo: { flex: 1, gap: 3 },
  variantLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  variantCost: { fontSize: 11, color: Colors.subtle, marginTop: 2 },
  variantMeta: { fontSize: 11, color: Colors.placeholder },
  variantActions: { flexDirection: "row", gap: 8 },
  editBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  variantBlock: { borderBottomWidth: 1, borderBottomColor: Colors.borderFaint },
  quickEdit: {
    gap: 10,
    paddingHorizontal: 12,
    paddingBottom: 14,
    paddingTop: 2,
  },
  quickRow: { flexDirection: "row", gap: 10 },
  deleteVarBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.errorLight ?? "#fff1f1",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.error,
  },
});
