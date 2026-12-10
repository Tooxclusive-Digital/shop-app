import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import type { ProductListRow } from "@/features/products/types/product.type";
import {
  useGetBundle,
  useGetBundleComponents,
  useCreateBundle,
  useUpdateBundleMetadata,
  useUpdateBundleComponents,
} from "../hooks/use-bundles";
import { ProductPickerSheet } from "./product-picker-sheet";
import type {
  BundleComponentProduct,
  BundleComponentsResponse,
  PlanLimitErrorBody,
} from "../types/bundle.type";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { Thumb } from "@/shared/ui/thumb";

type Props = {
  mode: "create" | "edit";
  bundleId?: string;
};

type ComponentDraft = {
  componentProductId: string;
  quantity: number;
  productName: string;
  imageUrl: string | null;
  /** The item's web-only settings, as loaded; absent on items added here. */
  web?: Pick<
    BundleComponentProduct,
    | "allowedVariantIds"
    | "choiceProductIds"
    | "choices"
    | "label"
    | "choiceLabel"
  >;
};

/** The bundle's web-only pricing, as loaded. */
type WebPricing = Pick<
  BundleComponentsResponse,
  "priceMode" | "fixedPrice" | "sharedOptions"
>;

/** What the web set on an item, in a line: "Scent: Lavender, Rose". */
function webSettingsLine(web: ComponentDraft["web"]): string | null {
  if (!web) return null;
  const parts: string[] = [];
  if (web.label) parts.push(web.label);
  if (web.choiceProductIds?.length) {
    const names = (web.choices ?? []).map((c) => c.name).filter(Boolean);
    parts.push(
      `${web.choiceLabel || "Choice"}: ${
        names.length ? names.join(", ") : `${web.choiceProductIds.length} products`
      }`,
    );
  }
  if (web.allowedVariantIds?.length) parts.push("Some variants only");
  return parts.length ? parts.join(" · ") : null;
}

function extractPlanLimitMessage(err: any): string | null {
  const status = err?.response?.status;
  if (status !== 403) return null;
  const body = err?.response?.data;
  const message: string | undefined = body?.error?.message ?? body?.message;
  if (message) return message;
  return "This feature isn't available on your current plan.";
}

function BundleFormScreenInner({ mode, bundleId }: Props) {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const isEdit = mode === "edit";

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [components, setComponents] = useState<ComponentDraft[]>([]);
  const [webPricing, setWebPricing] = useState<WebPricing>({});
  const { money } = useFormatMoney();
  const fixedPrice = webPricing.priceMode === "fixed";
  const [pickerOpen, setPickerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(!isEdit);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: bundleData, isLoading: bundleLoading } = useGetBundle(
    isEdit ? bundleId ?? null : null,
  );
  const { data: componentsData, isLoading: componentsLoading } =
    useGetBundleComponents(isEdit ? bundleId ?? null : null);

  const createBundle = useCreateBundle();
  const updateMetadata = useUpdateBundleMetadata();
  const updateComponents = useUpdateBundleComponents();

  useEffect(() => {
    if (!isEdit) return;
    if (hydrated) return;
    if (!bundleData || !componentsData) return;

    setName(bundleData.name ?? "");
    setDescription(bundleData.description ?? "");
    setDiscountPercent(
      componentsData.discountPercent != null
        ? String(componentsData.discountPercent)
        : "",
    );
    setComponents(
      componentsData.components.map((c: BundleComponentProduct) => ({
        componentProductId: c.componentProductId,
        quantity: c.quantity,
        productName: c.productName,
        imageUrl: c.imageUrl,
        web: {
          allowedVariantIds: c.allowedVariantIds ?? null,
          choiceProductIds: c.choiceProductIds ?? null,
          choices: c.choices ?? [],
          label: c.label ?? null,
          choiceLabel: c.choiceLabel ?? null,
        },
      })),
    );
    setWebPricing({
      priceMode: componentsData.priceMode,
      fixedPrice: componentsData.fixedPrice,
      sharedOptions: componentsData.sharedOptions,
    });
    setHydrated(true);
  }, [isEdit, hydrated, bundleData, componentsData]);

  const excludeIds = useMemo(
    () => [
      ...components.map((c) => c.componentProductId),
      ...(isEdit && bundleId ? [bundleId] : []),
    ],
    [components, isEdit, bundleId],
  );

  const totalUnits = useMemo(
    () => components.reduce((sum, c) => sum + c.quantity, 0),
    [components],
  );

  const handleSelectProduct = (product: ProductListRow, quantity: number) => {
    setComponents((prev) => {
      // A choice item isn't this product alone, so a new pick never
      // folds into one.
      const existingIdx = prev.findIndex(
        (c) =>
          c.componentProductId === product.id &&
          !c.web?.choiceProductIds?.length,
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: next[existingIdx].quantity + quantity,
        };
        return next;
      }
      return [
        ...prev,
        {
          componentProductId: product.id,
          quantity,
          productName: product.name,
          imageUrl: product.imageUrl,
        },
      ];
    });
    setPickerOpen(false);
  };

  // By position: a choice item can share its product with a plain one.
  const handleRemoveComponent = (index: number) => {
    setComponents((prev) =>
      prev.filter((_, i) => i !== index),
    );
  };

  const handleQuantityChange = (index: number, delta: number) => {
    setComponents((prev) =>
      prev.map((c, i) =>
        i === index ? { ...c, quantity: Math.max(1, c.quantity + delta) } : c,
      ),
    );
  };

  const validate = (): string | null => {
    if (!name.trim()) return "Bundle name is required.";
    const discount = Number(discountPercent || 0);
    if (!fixedPrice && (discountPercent.trim() === "" || Number.isNaN(discount))) {
      return "Discount percent is required.";
    }
    if (!fixedPrice && (discount < 0 || discount > 100)) {
      return "Discount percent must be between 0 and 100.";
    }
    if (components.length < 2) {
      return "Add at least 2 products to the bundle.";
    }
    if (components.some((c) => !Number.isInteger(c.quantity) || c.quantity < 1)) {
      return "Every component quantity must be a whole number of at least 1.";
    }
    return null;
  };

  const handleSubmit = async () => {
    const validationError = validate();
    if (validationError) {
      setErrorText(validationError);
      return;
    }
    setErrorText(null);
    setSubmitting(true);

    const discount = Number(discountPercent || 0);
    // Everything set on the web goes back as it came: the backend
    // replaces the items and pricing on every save.
    const items = components.map((c) => ({
      componentProductId: c.componentProductId,
      quantity: c.quantity,
      ...(c.web
        ? {
            allowedVariantIds: c.web.allowedVariantIds ?? null,
            choiceProductIds: c.web.choiceProductIds ?? null,
            label: c.web.label ?? null,
            choiceLabel: c.web.choiceLabel ?? null,
          }
        : {}),
    }));
    const pricing = {
      discountPercent: discount,
      ...(webPricing.priceMode ? { priceMode: webPricing.priceMode } : {}),
      ...(webPricing.priceMode
        ? { fixedPrice: webPricing.fixedPrice ?? null }
        : {}),
      ...(webPricing.sharedOptions
        ? { sharedOptions: webPricing.sharedOptions }
        : {}),
    };

    try {
      if (isEdit && bundleId) {
        await updateMetadata.mutateAsync({
          id: bundleId,
          payload: {
            storeId: activeStoreId,
            name: name.trim(),
            description: description.trim() || null,
          },
        });
        await updateComponents.mutateAsync({
          id: bundleId,
          payload: { items, ...pricing },
        });
        setSubmitting(false);
        router.back();
      } else {
        const created = await createBundle.mutateAsync({
          storeId: activeStoreId,
          productType: "bundle",
          status: "active",
          name: name.trim(),
          description: description.trim() || undefined,
        });

        try {
          await updateComponents.mutateAsync({
            id: created.id,
            payload: { items, ...pricing },
          });
          setSubmitting(false);
          router.replace(`/(screens)/products/bundles/${created.id}` as any);
        } catch (componentsErr: any) {
          setSubmitting(false);
          const planMessage = extractPlanLimitMessage(componentsErr);
          Alert.alert(
            "Bundle created",
            planMessage ??
              "The bundle was created, but saving components failed. You can retry from the edit screen.",
          );
          router.replace(`/(screens)/products/bundles/${created.id}` as any);
        }
      }
    } catch (err: any) {
      setSubmitting(false);
      const planMessage = extractPlanLimitMessage(err);
      if (planMessage) {
        Alert.alert("Upgrade required", planMessage);
      } else {
        setErrorText("Something went wrong. Please try again.");
      }
    }
  };

  const loading = isEdit && (bundleLoading || componentsLoading) && !hydrated;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title={isEdit ? "Edit bundle" : "New bundle"} />

        {loading ? (
          <View style={styles.loadingWrap}>
            <Text style={styles.loadingText}>Loading bundle…</Text>
          </View>
        ) : (
          <KeyboardAwareScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.form}>
              <Input
                label="Name"
                required
                placeholder="e.g. Starter Kit"
                value={name}
                onChangeText={setName}
              />

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={styles.textarea}
                  placeholder="Optional description"
                  placeholderTextColor={Colors.foregroundMuted}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              {fixedPrice ? (
                <View style={styles.fieldWrap}>
                  <Text style={styles.label}>Price</Text>
                  <Text style={styles.fixedPriceText}>
                    {money(webPricing.fixedPrice ?? 0)} for the set
                  </Text>
                  <Text style={styles.helperText}>
                    A fixed price, set on the web. Change it there.
                  </Text>
                </View>
              ) : (
              <View>
                <Input
                  label="Discount %"
                  required
                  placeholder="e.g. 15"
                  value={discountPercent}
                  onChangeText={(v) => setDiscountPercent(v.replace(/[^0-9.]/g, ""))}
                  keyboardType="numeric"
                />
                <Text style={styles.helperText}>
                  Percent off the total price of the products chosen — not a
                  fixed bundle price.
                </Text>
              </View>
              )}

              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Components</Text>
                <Text style={styles.summaryText}>
                  {components.length} product{components.length !== 1 ? "s" : ""} ·{" "}
                  {totalUnits} total unit{totalUnits !== 1 ? "s" : ""}
                </Text>
              </View>
              {webPricing.sharedOptions?.length ? (
                <Text style={styles.helperText}>
                  Picked once for every item:{" "}
                  {webPricing.sharedOptions.join(", ")}. Set on the web.
                </Text>
              ) : null}

              {components.length === 0 ? (
                <View style={styles.emptyComponents}>
                  <Feather name="box" size={22} color={Colors.placeholder} />
                  <Text style={styles.emptyComponentsText}>
                    No products added yet
                  </Text>
                </View>
              ) : (
                <View style={styles.componentsList}>
                  {components.map((c, index) => (
                    <View
                      key={`${c.componentProductId}-${index}`}
                      style={styles.componentRow}
                    >
                      <Thumb uri={c.imageUrl} size={40} />
                      <View style={styles.componentContent}>
                        <Text style={styles.componentName} numberOfLines={1}>
                          {c.productName}
                        </Text>
                        {webSettingsLine(c.web) ? (
                          <Text style={styles.webNote} numberOfLines={2}>
                            {webSettingsLine(c.web)} · Set on the web
                          </Text>
                        ) : null}
                        <View style={styles.componentStepper}>
                          <Pressable
                            style={styles.stepperBtn}
                            onPress={() =>
                              handleQuantityChange(index, -1)
                            }
                            hitSlop={8}
                          >
                            <Feather name="minus" size={14} color={Colors.foreground} />
                          </Pressable>
                          <Text style={styles.stepperValue}>{c.quantity}</Text>
                          <Pressable
                            style={styles.stepperBtn}
                            onPress={() =>
                              handleQuantityChange(index, 1)
                            }
                            hitSlop={8}
                          >
                            <Feather name="plus" size={14} color={Colors.foreground} />
                          </Pressable>
                        </View>
                      </View>
                      <Pressable
                        onPress={() => handleRemoveComponent(index)}
                        hitSlop={8}
                        style={styles.removeBtn}
                      >
                        <Feather name="x-circle" size={20} color={Colors.error} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              <Button variant="outline" onPress={() => setPickerOpen(true)}>
                Add product
              </Button>

              {!!errorText && <Text style={styles.errorText}>{errorText}</Text>}

              <Button onPress={handleSubmit} loading={submitting}>
                {isEdit ? "Save Changes" : "Create Bundle"}
              </Button>
            </View>
          </KeyboardAwareScrollView>
        )}
      </View>

      <ProductPickerSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handleSelectProduct}
        excludeIds={excludeIds}
        storeId={activeStoreId}
      />
        </View>
    </SafeAreaView>
  );
}

export function BundleFormScreen(props: Props) {
  return (
    <PlanScreenGate feature="bundles" featureName="Bundles">
      <BundleFormScreenInner {...props} />
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },
  form: { gap: 16 },
  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingText: { fontSize: 13, color: Colors.placeholder },
  fieldWrap: { gap: 6 },
  label: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  textarea: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 90,
    fontSize: 14,
    color: Colors.foreground,
  },
  helperText: {
    fontSize: 12,
    color: Colors.placeholder,
    marginTop: 6,
    lineHeight: 17,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  summaryText: { fontSize: 12, color: Colors.placeholder },
  webNote: { fontSize: 12, color: Colors.foregroundMuted },
  fixedPriceText: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  emptyComponents: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 24,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: Colors.muted,
  },
  emptyComponentsText: { fontSize: 13, color: Colors.placeholder },
  componentsList: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    overflow: "hidden",
  },
  componentRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  componentThumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  componentThumbImg: { width: "100%", height: "100%" },
  componentContent: { flex: 1, gap: 6 },
  componentName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  componentStepper: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepperBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperValue: {
    minWidth: 18,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  removeBtn: { padding: 2 },
  errorText: {
    fontSize: 13,
    color: Colors.error,
    textAlign: "center",
  },
});
