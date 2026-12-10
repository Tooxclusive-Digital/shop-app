import { DimensionUnitChips } from "./dimension-unit-chips";
import {
  asDimensionUnit,
  DEFAULT_DIMENSION_UNIT,
  type DimensionUnit,
} from "../config/dimension-units";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useEffect, useRef, useMemo } from "react";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Feather } from "@expo/vector-icons";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import {
  RichEditor,
  RichToolbar,
  actions,
} from "react-native-pell-rich-editor";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { useGetProduct, useUpdateProduct } from "../hooks/use-products";
import { useGenerateProductContent } from "../hooks/use-generate-product-content";
import { useGetCollections } from "@/features/collections/hooks/use-collections";
import { CreateCollectionSheet } from "@/features/collections/ui/create-collection-sheet";
import { CategoryPicker } from "./category-picker";
import { useGenerateSeo } from "@/features/seo/hooks/use-generate-seo";
import { GenerateWithAiButton } from "./generate-with-ai-button";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import {
  usePickProductImages,
  useUploadProductImages,
} from "../hooks/use-product-images";
import { ProductImages } from "./product-images";
import { ProductVideoField } from "./product-video-field";
import { useProductVideo } from "../hooks/use-product-video";
import {
  formatVideoMeta,
  isVideoMime,
  maxProductPhotos,
} from "../config/media-limits";
import { MediaPickerSheet } from "@/features/media/ui/media-picker-sheet";
import { SkeletonDetailCard } from "@/shared/ui/skeleton";
import { Toggle } from "@/shared/ui/toggle";
import type { ProductStatus } from "../types/product.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

const STATUS_OPTIONS: { value: ProductStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Published" },
  { value: "archived", label: "Archived" },
];

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: any;
  multiline?: boolean;
  hint?: string;
};

function Field({
  label,
  required,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  hint,
}: FieldProps & { required?: boolean }) {
  return (
    <View style={fieldStyles.wrap}>
      <Text style={fieldStyles.label}>
        {label}
        {required && <RequiredMark />}
      </Text>
      <TextInput
        style={[fieldStyles.input, multiline && fieldStyles.multiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.placeholder}
        keyboardType={keyboardType ?? "default"}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
      />
      {!!hint && <Text style={fieldStyles.hint}>{hint}</Text>}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
  multiline: { height: 100, paddingTop: 10 },
  hint: { fontSize: 11, color: Colors.subtle },
});

type SectionProps = { title: string; children: React.ReactNode };
function Section({ title, children }: SectionProps) {
  return (
    <View style={sectionStyles.wrap}>
      <Text style={sectionStyles.title}>{title}</Text>
      <View style={sectionStyles.body}>{children}</View>
    </View>
  );
}
const sectionStyles = StyleSheet.create({
  wrap: { gap: 0 },
  title: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  body: { gap: 16 },
});

type RichFieldProps = {
  label: string;
  editorRef: React.RefObject<RichEditor | null>;
  initialHTML: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
};

function RichField({
  label,
  editorRef,
  initialHTML,
  onChange,
  placeholder,
  minHeight = 140,
}: RichFieldProps) {
  return (
    <View style={richStyles.wrap}>
      <Text style={richStyles.label}>{label}</Text>
      <View style={richStyles.editorWrapper}>
        <RichToolbar
          editor={editorRef}
          actions={[
            actions.setBold,
            actions.setItalic,
            actions.setUnderline,
            actions.heading1,
            actions.heading2,
            actions.insertBulletsList,
            actions.insertOrderedList,
            actions.insertLink,
            actions.blockquote,
            actions.undo,
            actions.redo,
          ]}
          style={richStyles.toolbar}
          iconTint={Colors.foreground}
          selectedIconTint={Colors.primary}
          selectedButtonStyle={{ backgroundColor: Colors.primaryLight }}
        />
        <RichEditor
          ref={editorRef}
          initialContentHTML={initialHTML}
          onChange={onChange}
          placeholder={placeholder}
          style={[richStyles.editor, { minHeight }]}
          editorStyle={{
            backgroundColor: Colors.background,
            color: Colors.foreground,
            placeholderColor: Colors.placeholder,
            contentCSSText: `
              font-family: -apple-system, sans-serif;
              font-size: 14px;
              line-height: 1.6;
              padding: 10px;
            `,
          }}
          useContainer
          scrollEnabled={false}
        />
      </View>
    </View>
  );
}

const richStyles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  editorWrapper: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    overflow: "hidden",
  },
  toolbar: {
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  editor: {
    backgroundColor: Colors.background,
  },
});

type Props = { productId: string };

export function EditProductScreen({ productId }: Props) {
  const contentWidth = useContentWidth();
  const { data: product, isLoading } = useGetProduct(productId);
  const updateMutation = useUpdateProduct(productId);
  const { upload } = useUploadProductImages();
  const { activeStoreId } = useStoreScope();
  const { data: collections } = useGetCollections();
  const { permissions } = useAuthPermissions();
  // Backend gates both AI endpoints on products.update — see
  // ProductsController#generateContent / SeoController relies on the plan
  // guard only, but the product-content endpoint additionally requires
  // this. There's no screen-level PermissionScreenGate on the edit screen
  // (unlike create), so this button-level check is the only guard.
  const canGenerate = permissions.includes("products.update");
  const { generate: generateSeo, isGenerating: isGeneratingSeo } =
    useGenerateSeo();
  const { generate: generateContent, isGenerating: isGeneratingContent } =
    useGenerateProductContent();

  const isSimple = product?.productType === "simple";
  // The backend's photo cap: 40 with options, 9 without (#190). Variants
  // pick their photos from this gallery rather than uploading their own.
  const maxImages = maxProductPhotos(product?.productType);
  // The gallery's one video (admin #101) shows on its own and doesn't
  // count as a photo.
  const savedPhotos = (product?.images ?? []).filter(
    (img) => !isVideoMime(img.mimeType),
  );
  const savedVideo = (product?.images ?? []).find((img) =>
    isVideoMime(img.mimeType),
  );
  // New picks are limited by what's left after the saved photos.
  const savedImageCount = savedPhotos.length;
  const maxNewImages = Math.max(0, maxImages - savedImageCount);
  const video = useProductVideo();
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const [removingVideo, setRemovingVideo] = useState(false);

  // Removing the saved video is immediate, as on admin, and leaves the
  // default photo alone.
  const removeSavedVideo = (imageId: string) =>
    Alert.alert("Remove the video?", "It comes off the product straight away.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          setRemovingVideo(true);
          try {
            await axios.delete(`/api/product-images/${imageId}`);
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ["product", productId] }),
              queryClient.invalidateQueries({
                queryKey: ["product-gallery", productId],
              }),
            ]);
          } catch (e: any) {
            video.setError(
              getApiErrorMessage(e) ?? "Could not remove the video.",
            );
          } finally {
            setRemovingVideo(false);
          }
        },
      },
    ]);

  const {
    images: localImages,
    pick,
    addFromLibrary,
    remove,
    clear,
  } = usePickProductImages(maxNewImages);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);

  // Rich editor refs
  const descEditor = useRef<RichEditor>(null);
  const detailsEditor = useRef<RichEditor>(null);

  const [defaultIndex, setDefaultIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProductStatus>("draft");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [howItFeels, setHowItFeels] = useState("");
  const [whyLove, setWhyLove] = useState("");
  const [details, setDetails] = useState("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const selectedCategoryNames = (collections ?? [])
    .filter((c) => categoryIds.includes(c.id))
    .map((c) => c.name);
  const [createCollectionOpen, setCreateCollectionOpen] = useState(false);
  const [autoSelectCategoryId, setAutoSelectCategoryId] = useState<
    string | null
  >(null);
  const [moq, setMoq] = useState("1");
  // Simple fields
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [regularPrice, setRegularPrice] = useState("0");
  const [salePrice, setSalePrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const { money } = useFormatMoney();

  /**
   * Margin against what the customer actually pays — a sale price wins
   * over the regular one, since a discounted item's real margin is what
   * matters before discounting further. Mirrors the admin's
   * PricingFields so the two agree.
   */
  const margin = useMemo(() => {
    const toNum = (v: string) => {
      const t = v.trim();
      if (!t) return null;
      const n = Number(t);
      return Number.isFinite(n) ? n : null;
    };
    const c = toNum(costPrice);
    const sale = toNum(salePrice);
    const effective = sale ?? toNum(regularPrice);
    if (c === null || effective === null || effective <= 0) return null;
    const profit = effective - c;
    return { profit, percent: (profit / effective) * 100, onSale: sale !== null };
  }, [costPrice, salePrice, regularPrice]);
  const [stockQuantity, setStockQuantity] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState("");
  const [weight, setWeight] = useState("");
  const [length, setLength] = useState("");
  const [dimensionUnit, setDimensionUnit] = useState<DimensionUnit>(
    DEFAULT_DIMENSION_UNIT,
  );
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [channels, setChannels] = useState<string[]>(["storefront", "pos"]);

  useEffect(() => {
    if (!product) return;
    setName(product.name ?? "");
    setDescription(product.description ?? "");
    setStatus(product.status ?? "draft");
    setSeoTitle(product.seoTitle ?? "");
    setSeoDescription(product.seoDescription ?? "");
    setHowItFeels((product.metadata as any)?.how_it_feels_and_looks ?? "");
    setWhyLove((product.metadata as any)?.why_you_will_love_it ?? "");
    setDetails((product.metadata as any)?.details ?? "");
    setCategoryIds(product.categoryIds ?? []);
    setMoq(String(product.moq ?? "1"));
    setSku(product.sku ?? "");
    setBarcode(product.barcode ?? "");
    // These arrive as numbers for some products despite the string|null
    // type — String(...) instead of trusting the declared type, since a
    // bare number in state breaks the .trim() calls in handleSave.
    setRegularPrice(
      product.regularPrice != null ? String(product.regularPrice) : "0",
    );
    setSalePrice(product.salePrice != null ? String(product.salePrice) : "");
    setCostPrice(product.costPrice != null ? String(product.costPrice) : "");
    setStockQuantity(
      product.stockQuantity != null ? String(product.stockQuantity) : "",
    );
    setLowStockThreshold(
      product.lowStockThreshold != null
        ? String(product.lowStockThreshold)
        : "",
    );
    setWeight(product.weight != null ? String(product.weight) : "");
    setLength(product.length != null ? String(product.length) : "");
    setDimensionUnit(asDimensionUnit(product.dimensionUnit));
    setWidth(product.width != null ? String(product.width) : "");
    setHeight(product.height != null ? String(product.height) : "");
    setDefaultIndex(product.defaultImageIndex ?? 0);
    setChannels(product.channels ?? ["storefront", "pos"]);

    // Set rich editor content after mount
    setTimeout(() => {
      descEditor.current?.setContentHTML(product.description ?? "");
      detailsEditor.current?.setContentHTML(
        (product.metadata as any)?.details ?? "",
      );
    }, 300);
  }, [product]);

  const handleGenerateSeo = async () => {
    if (!activeStoreId || !name.trim()) {
      setError("Add a product name first");
      return;
    }
    setError(null);
    const result = await generateSeo({
      entityType: "product",
      storeId: activeStoreId,
      name: name.trim(),
      description: description || undefined,
    });
    if (result) {
      setSeoTitle(result.seoTitle);
      setSeoDescription(result.seoDescription);
    } else {
      setError("Failed to generate SEO copy");
    }
  };

  const handleGenerateContent = async () => {
    if (!activeStoreId || !name.trim()) {
      setError("Add a product name first");
      return;
    }
    setError(null);
    const result = await generateContent({
      storeId: activeStoreId,
      name: name.trim(),
      description: description || undefined,
      categoryNames: selectedCategoryNames,
    });
    if (result) {
      setDescription(result.description);
      descEditor.current?.setContentHTML(result.description);
      setDetails(result.details);
      detailsEditor.current?.setContentHTML(result.details);
      setHowItFeels(result.howItFeelsAndLooks);
      setWhyLove(result.whyYouWillLoveIt);
    } else {
      setError("Failed to generate product content");
    }
  };

  const toggleChannel = (channel: string, enabled: boolean) => {
    setChannels((prev) =>
      enabled
        ? [...new Set([...prev, channel])]
        : prev.filter((c) => c !== channel),
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError("Product name is required");
      return;
    }
    setError(null);
    setSaving(true);

    try {
      let imagesDto: any[] | undefined;
      if (localImages.length > 0 || video.pending) {
        // The backend replaces the whole image set — saved images must be
        // re-submitted (by url) ahead of the new ones or they'd be deleted.
        const saved = savedPhotos.map((img: any, idx: number) => ({
          url: img.url,
          fileName: img.fileName ?? undefined,
          mimeType: img.mimeType ?? "image/jpeg",
          altText: img.altText ?? name.trim(),
          position: idx,
        }));
        const fresh = await upload(localImages, name.trim());
        imagesDto = [
          ...saved,
          ...fresh.map((f) => ({ ...f, position: saved.length + f.position })),
        ];

        // The video goes last: a new pick replaces the saved one, which
        // is otherwise re-submitted so the save doesn't drop it.
        const videoDto = video.pending
          ? await video.upload(productId, name.trim())
          : savedVideo
            ? {
                url: savedVideo.url,
                fileName: savedVideo.fileName ?? undefined,
                mimeType: savedVideo.mimeType!,
                altText: savedVideo.altText ?? name.trim(),
              }
            : null;
        if (videoDto) {
          imagesDto.push({ ...videoDto, position: imagesDto.length });
        }
      }

      const md: Record<string, string> = {};
      if (howItFeels.trim()) md.how_it_feels_and_looks = howItFeels.trim();
      if (whyLove.trim()) md.why_you_will_love_it = whyLove.trim();
      if (details.trim()) md.details = details.trim();

      const payload: any = {
        storeId: activeStoreId,
        name: name.trim(),
        description: description.trim() || null,
        status,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
        categoryIds,
        channels,
        metadata: md,
        moq: moq || "1",
        defaultImageIndex: isSimple ? defaultIndex : 0,
        ...(imagesDto ? { images: imagesDto } : {}),
        ...(isSimple
          ? {
              sku: sku.trim() || null,
              barcode: barcode.trim() || null,
              regularPrice: regularPrice || "0",
              salePrice: salePrice.trim() || null,
              // Null, not zero: a product whose cost is unknown must stay
              // unknown — the profit reports exclude null and would read
              // zero as free.
              costPrice: costPrice.trim() || null,
              stockQuantity: stockQuantity.trim() || null,
              lowStockThreshold: lowStockThreshold.trim() || null,
              weight: weight.trim() || null,
              length: length.trim() || null,
              width: width.trim() || null,
              height: height.trim() || null,
              dimensionUnit,
            }
          : {}),
      };

      await updateMutation.mutateAsync(payload);
      clear();
      video.clear();
      router.back();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not save — please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader title="Edit product" />

          <KeyboardAwareScrollView contentContainerStyle={styles.content}>
            <SkeletonDetailCard rows={4} />
            <SkeletonDetailCard rows={3} />
            <SkeletonDetailCard rows={4} />
          </KeyboardAwareScrollView>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={styles.flex}
    >
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays
            full-bleed. */}
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader
            title="Edit product"
            right={
              <Pressable
                style={({ pressed }) => [
                  styles.saveBtn,
                  pressed && { opacity: 0.8 },
                ]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.saveBtnText}>Save</Text>
                )}
              </Pressable>
            }
          />

            <KeyboardAwareScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
            >
              {/* Basic */}
              <View style={styles.card}>
                <Section title="Basic Information">
                  <Field
                    label="Name"
                    required
                    value={name}
                    onChangeText={setName}
                    placeholder="Product name"
                  />
                  {canGenerate && (
                    <GenerateWithAiButton
                      label="Generate content with AI"
                      onGenerate={handleGenerateContent}
                      isGenerating={isGeneratingContent}
                      disabled={!name.trim()}
                    />
                  )}
                  <RichField
                    label="Description"
                    editorRef={descEditor}
                    initialHTML={product?.description ?? ""}
                    onChange={setDescription}
                    placeholder="Describe your product…"
                    minHeight={140}
                  />
                  <Field
                    label="MOQ"
                    value={moq}
                    onChangeText={setMoq}
                    placeholder="1"
                    keyboardType="numeric"
                    hint="Minimum order quantity"
                  />
                </Section>
              </View>

              {/* Collections (product-facing name for the same "category"
                  entity the Collections screen manages) */}
              <View style={styles.card}>
                <View style={styles.categoriesHeaderRow}>
                  <Text style={styles.categoriesTitle}>Collections</Text>
                  <Pressable
                    style={styles.addCollectionBtn}
                    onPress={() => setCreateCollectionOpen(true)}
                  >
                    <Feather name="plus-circle" size={15} color={Colors.primary} />
                    <Text style={styles.addCollectionBtnText}>
                      Add collection
                    </Text>
                  </Pressable>
                </View>
                <CategoryPicker
                  selectedIds={categoryIds}
                  onChange={setCategoryIds}
                  autoSelectId={autoSelectCategoryId}
                  onAutoSelected={() => setAutoSelectCategoryId(null)}
                />
              </View>

              {/* Status */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Status</Text>
                <View style={styles.statusRow}>
                  {STATUS_OPTIONS.map((s) => (
                    <Pressable
                      key={s.value}
                      style={[
                        styles.statusBtn,
                        status === s.value && styles.statusBtnActive,
                      ]}
                      onPress={() => setStatus(s.value)}
                    >
                      <Text
                        style={[
                          styles.statusBtnText,
                          status === s.value && styles.statusBtnTextActive,
                        ]}
                      >
                        {s.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Sales channels */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Sales Channels</Text>
                <Text style={styles.channelHint}>
                  Where this product is sellable. Turn a channel off to hide it
                  there without affecting other channels.
                </Text>
                <View style={styles.channelRow}>
                  <Text style={styles.channelLabel}>Online store</Text>
                  <Toggle
                    value={channels.includes("storefront")}
                    onValueChange={(v) => toggleChannel("storefront", v)}
                  />
                </View>
                <View style={styles.divider} />
                <View style={styles.channelRow}>
                  <Text style={styles.channelLabel}>POS</Text>
                  <Toggle
                    value={channels.includes("pos")}
                    onValueChange={(v) => toggleChannel("pos", v)}
                  />
                </View>
              </View>

              {/* Images */}
              <View style={styles.card}>
                <ProductImages
                  images={localImages}
                  savedImages={savedPhotos}
                  maxImages={maxImages}
                  defaultIndex={defaultIndex}
                  onPick={() => setImagePickerOpen(true)}
                  onRemove={remove}
                  onSetDefault={setDefaultIndex}
                />
                <ProductVideoField
                  hasVideo={!!video.pending || !!savedVideo}
                  savedUrl={savedVideo?.url ?? null}
                  name={video.pending?.fileName ?? savedVideo?.fileName}
                  meta={
                    video.pending
                      ? formatVideoMeta(
                          video.pending.seconds,
                          video.pending.bytes,
                        )
                      : formatVideoMeta(null, savedVideo?.size)
                  }
                  isNew={!!video.pending}
                  progress={video.progress}
                  heavy={video.heavy}
                  error={video.error}
                  removing={removingVideo}
                  disabled={saving && video.progress == null}
                  onPick={video.pick}
                  onRemove={() =>
                    video.pending
                      ? video.clear()
                      : savedVideo?.id && removeSavedVideo(savedVideo.id)
                  }
                />
              </View>

              {/* Simple product fields */}
              {isSimple && (
                <View style={styles.card}>
                  <Section title="Pricing & Inventory">
                    <View style={styles.row}>
                      <View style={styles.rowField}>
                        <Field
                          label="SKU"
                          value={sku}
                          onChangeText={setSku}
                          placeholder="SKU-001"
                        />
                      </View>
                      <View style={styles.rowField}>
                        <Field
                          label="Barcode"
                          value={barcode}
                          onChangeText={setBarcode}
                          placeholder="Optional"
                        />
                      </View>
                    </View>
                    <View style={styles.row}>
                      <View style={styles.rowField}>
                        <Field
                          label="Regular Price"
                          value={regularPrice}
                          onChangeText={setRegularPrice}
                          placeholder="0"
                          keyboardType="decimal-pad"
                        />
                      </View>
                      <View style={styles.rowField}>
                        <Field
                          label="Sale Price"
                          value={salePrice}
                          onChangeText={setSalePrice}
                          placeholder="Optional"
                          keyboardType="decimal-pad"
                        />
                      </View>
                    </View>
                    <View style={styles.row}>
                      <View style={styles.rowField}>
                        <Field
                          label="Cost Price"
                          value={costPrice}
                          onChangeText={setCostPrice}
                          placeholder="Optional"
                          keyboardType="decimal-pad"
                        />
                      </View>
                      <View style={styles.rowField} />
                    </View>

                    {/* What the cost price is for, shown as soon as both
                        numbers exist rather than waiting for a report. */}
                    {margin ? (
                      <View
                        style={[
                          styles.marginBox,
                          margin.profit < 0 && styles.marginBoxLoss,
                        ]}
                      >
                        <Feather
                          name={
                            margin.profit >= 0 ? "trending-up" : "trending-down"
                          }
                          size={14}
                          color={
                            margin.profit >= 0 ? Colors.success : Colors.error
                          }
                        />
                        <Text
                          style={[
                            styles.marginText,
                            margin.profit < 0 && styles.marginTextLoss,
                          ]}
                        >
                          {money(margin.profit)} profit ·{" "}
                          {margin.percent.toFixed(1)}% margin
                          {margin.onSale ? " at the sale price" : ""}
                        </Text>
                      </View>
                    ) : null}
                    <View style={styles.row}>
                      <View style={styles.rowField}>
                        <Field
                          label="Stock Qty"
                          value={stockQuantity}
                          onChangeText={setStockQuantity}
                          placeholder="0"
                          keyboardType="numeric"
                        />
                      </View>
                      <View style={styles.rowField}>
                        <Field
                          label="Low Stock"
                          value={lowStockThreshold}
                          onChangeText={setLowStockThreshold}
                          placeholder="5"
                          keyboardType="numeric"
                        />
                      </View>
                    </View>
                  </Section>

                  <View style={{ height: 16 }} />

                  <Section title="Dimensions">
                    <DimensionUnitChips
                      value={dimensionUnit}
                      onChange={setDimensionUnit}
                    />
                    <View style={styles.row}>
                      <View style={styles.rowField}>
                        <Field
                          label="Weight (kg)"
                          value={weight}
                          onChangeText={setWeight}
                          placeholder="0"
                          keyboardType="decimal-pad"
                        />
                      </View>
                      <View style={styles.rowField}>
                        <Field
                          label={`Length (${dimensionUnit})`}
                          value={length}
                          onChangeText={setLength}
                          placeholder="0"
                          keyboardType="decimal-pad"
                        />
                      </View>
                    </View>
                    <View style={styles.row}>
                      <View style={styles.rowField}>
                        <Field
                          label={`Width (${dimensionUnit})`}
                          value={width}
                          onChangeText={setWidth}
                          placeholder="0"
                          keyboardType="decimal-pad"
                        />
                      </View>
                      <View style={styles.rowField}>
                        <Field
                          label={`Height (${dimensionUnit})`}
                          value={height}
                          onChangeText={setHeight}
                          placeholder="0"
                          keyboardType="decimal-pad"
                        />
                      </View>
                    </View>
                  </Section>
                </View>
              )}

              {/* Product details */}
              <View style={styles.card}>
                <Section title="Product Details">
                  <Field
                    label="How it feels & looks"
                    value={howItFeels}
                    onChangeText={setHowItFeels}
                    placeholder="Texture, feel, fit…"
                    multiline
                  />
                  <Field
                    label="Why you'll love it"
                    value={whyLove}
                    onChangeText={setWhyLove}
                    placeholder="Key benefits…"
                    multiline
                  />
                  <RichField
                    label="Details"
                    editorRef={detailsEditor}
                    initialHTML={(product?.metadata as any)?.details ?? ""}
                    onChange={setDetails}
                    placeholder="Additional details, materials, care instructions…"
                    minHeight={140}
                  />
                </Section>
              </View>

              {/* SEO */}
              <View style={styles.card}>
                <Section title="Search & sharing (SEO)">
                  {canGenerate && (
                    <GenerateWithAiButton
                      label="Generate SEO copy with AI"
                      onGenerate={handleGenerateSeo}
                      isGenerating={isGeneratingSeo}
                      disabled={!name.trim()}
                    />
                  )}
                  <Field
                    label="SEO Title"
                    value={seoTitle}
                    onChangeText={setSeoTitle}
                    placeholder="Optional"
                  />
                  <View style={styles.charRow}>
                    <Text style={styles.charCount}>{seoTitle.length}/70</Text>
                  </View>
                  <Field
                    label="SEO Description"
                    value={seoDescription}
                    onChangeText={setSeoDescription}
                    placeholder="Optional"
                    multiline
                  />
                  <View style={styles.charRow}>
                    <Text style={styles.charCount}>
                      {seoDescription.length}/160
                    </Text>
                  </View>
                </Section>
              </View>

              {/* Variants link */}
              {!isSimple && (
                <Pressable
                  style={({ pressed }) => [
                    styles.variantsBtn,
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={() =>
                    router.push(
                      `/(screens)/products/${productId}/variants` as any,
                    )
                  }
                >
                  <View style={styles.variantsBtnLeft}>
                    <Feather
                      name="git-branch"
                      size={20}
                      color={Colors.primary}
                    />
                    <View>
                      <Text style={styles.variantsBtnTitle}>
                        Options & Variants
                      </Text>
                      <Text style={styles.variantsBtnSub}>
                        Manage sizes, colors, pricing per variant
                      </Text>
                    </View>
                  </View>
                  <Feather
                    name="chevron-right"
                    size={16}
                    color={Colors.subtle}
                  />
                </Pressable>
              )}

              {/* Specifications link (admin #129) */}
              <Pressable
                style={({ pressed }) => [
                  styles.variantsBtn,
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() =>
                  router.push(`/(screens)/products/${productId}/specs` as any)
                }
              >
                <View style={styles.variantsBtnLeft}>
                  <Feather name="list" size={20} color={Colors.primary} />
                  <View>
                    <Text style={styles.variantsBtnTitle}>Specifications</Text>
                    <Text style={styles.variantsBtnSub}>
                      Sizes, materials and care, and a dimensions diagram
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={16} color={Colors.subtle} />
              </Pressable>

              {error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <View style={{ height: 40 }} />
            </KeyboardAwareScrollView>
        </View>

        <MediaPickerSheet
          open={imagePickerOpen}
          onClose={() => setImagePickerOpen(false)}
          onSelect={addFromLibrary}
          multiple
          title="Product images"
        />

        {createCollectionOpen && (
          <CreateCollectionSheet
            open
            onClose={() => setCreateCollectionOpen(false)}
            onCreated={(id) => setAutoSelectCategoryId(id)}
          />
        )}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16 },
  marginBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.successLight,
  },
  marginBoxLoss: { backgroundColor: Colors.errorLight },
  marginText: { flex: 1, fontSize: 12, color: Colors.success },
  marginTextLoss: { color: Colors.error },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.primary,
    borderRadius: 10,
  },
  saveBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  categoriesHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  categoriesTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  addCollectionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  addCollectionBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primary,
  },
  card: { gap: 16 },
  cardTitle: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  statusRow: { flexDirection: "row", gap: 8 },
  statusBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  statusBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  statusBtnText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  statusBtnTextActive: { color: Colors.primary },
  channelHint: {
    fontSize: 12,
    color: Colors.placeholder,
    lineHeight: 17,
    marginTop: -8,
  },
  channelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 2,
  },
  channelLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
  row: { flexDirection: "row", gap: 10 },
  rowField: { flex: 1 },
  charRow: { alignItems: "flex-end" },
  charCount: { fontSize: 11, color: Colors.subtle },
  variantsBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  variantsBtnLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  variantsBtnTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  variantsBtnSub: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
});
