import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  FlatList,
  Image,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useMemo, useState } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { useContentWidth } from "@/shared/ui/content-container";
import { Feather } from "@expo/vector-icons";
import {
  useCreateService,
  useUpdateService,
  useServices,
} from "../hooks/use-services";
import { useServiceCategories } from "@/features/booking/service-categories/hooks/use-service-categories";
import { MediaPickerSheet } from "@/features/media/ui/media-picker-sheet";
import { useServiceImageUpload } from "../hooks/use-service-image-upload";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type { Service, ServicePricingType } from "../types/service.type";
import type { MediaFile } from "@/features/media/types/media.type";
import { RequiredMark } from "@/shared/ui/required-mark";

type Props = {
  /** Omit to create; pass an id to edit. */
  serviceId?: string;
};

const PRICING_TYPES: { value: ServicePricingType; label: string }[] = [
  { value: "flat", label: "Flat" },
  { value: "perPerson", label: "Per person" },
  { value: "fromPrice", label: "From price" },
  { value: "custom", label: "Custom" },
];

/**
 * Resolves the record before the form mounts.
 *
 * The form used to sync twenty-one pieces of state from `service` inside
 * an effect, which is the repo's set-state-in-effect rule and also how a
 * late-arriving fetch could overwrite something already typed. Splitting
 * it this way lets the form initialise straight from the record.
 */
export function ServiceFormScreen({ serviceId }: Props) {
  const isEdit = !!serviceId;
  const { data: services = [], isLoading } = useServices();
  const service = useMemo(
    () => (isEdit ? services.find((s) => s.id === serviceId) : undefined),
    [services, serviceId, isEdit],
  );

  if (isEdit && !service) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        <WashHeader title="Service" onBack={() => router.back()} />
        <View style={styles.placeholder}>
          {isLoading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <Text style={styles.placeholderText}>
              That service no longer exists.
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return <ServiceForm serviceId={serviceId} service={service} />;
}

function ServiceForm({
  serviceId,
  service,
}: {
  serviceId?: string;
  service?: Service;
}) {
  const isEdit = !!serviceId;
  const contentWidth = useContentWidth();
  const onClose = () => router.back();
  const { activeStoreId } = useStoreScope();
  const createService = useCreateService();
  const updateService = useUpdateService(serviceId ?? "");
  const { data: categories = [] } = useServiceCategories();
  const { resolveFromPicker, resolving: imageResolving } =
    useServiceImageUpload();

  // Straight from the record rather than synced into state by an effect —
  // the screen only mounts once it is loaded, so there is nothing to sync
  // later and nothing that can overwrite what a merchant has typed.
  const [imageId, setImageId] = useState<string | null>(
    service?.imageId ?? null,
  );
  const [imageUrl, setImageUrl] = useState<string | null>(
    service?.imageUrl ?? null,
  );
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [name, setName] = useState(service?.name ?? "");
  const [description, setDescription] = useState(service?.description ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(
    service?.categoryId ?? null,
  );
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [pricingType, setPricingType] = useState<ServicePricingType>(
    service?.pricingType ?? "flat",
  );
  const [price, setPrice] = useState(
    service?.priceMinor != null ? (service.priceMinor / 100).toFixed(2) : "",
  );
  const [priceSuffix, setPriceSuffix] = useState(service?.priceSuffix ?? "");
  const [depositPercent, setDepositPercent] = useState(
    service?.depositPercent != null ? String(service.depositPercent) : "",
  );
  const [durationMinutes, setDurationMinutes] = useState(
    service?.durationMinutes != null ? String(service.durationMinutes) : "60",
  );
  const [bufferBeforeMinutes, setBufferBeforeMinutes] = useState(
    String(service?.bufferBeforeMinutes ?? 0),
  );
  const [bufferAfterMinutes, setBufferAfterMinutes] = useState(
    String(service?.bufferAfterMinutes ?? 0),
  );
  const [minLeadTimeHours, setMinLeadTimeHours] = useState(
    service?.minLeadTimeHours != null ? String(service.minLeadTimeHours) : "",
  );
  const [maxAdvanceDays, setMaxAdvanceDays] = useState(
    service?.maxAdvanceDays != null ? String(service.maxAdvanceDays) : "",
  );
  const [maxPartySize, setMaxPartySize] = useState(
    service?.maxPartySize != null ? String(service.maxPartySize) : "1",
  );
  const [isActive, setIsActive] = useState(service?.isActive ?? true);
  const [isBookableOnline, setIsBookableOnline] = useState(
    service?.isBookableOnline ?? true,
  );
  const [error, setError] = useState<string | null>(null);

  const selectedCategory = categories.find((c) => c.id === categoryId);

  const handlePickImage = async (items: MediaFile[]) => {
    const picked = items[0];
    if (!picked) return;
    setError(null);
    try {
      const resolved = await resolveFromPicker(picked);
      setImageId(resolved.id);
      setImageUrl(resolved.url);
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not use that image");
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    if (!durationMinutes.trim() || Number.isNaN(Number(durationMinutes))) {
      setError("Duration is required");
      return;
    }
    setError(null);

    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      categoryId: categoryId ?? undefined,
      // null clears the image on update; on create, an unset field is
      // simply omitted (undefined) rather than sent as null.
      imageId: isEdit ? imageId : imageId ?? undefined,
      pricingType,
      priceMinor:
        pricingType !== "custom" && price.trim()
          ? Math.round(parseFloat(price) * 100)
          : undefined,
      priceSuffix: priceSuffix.trim() || undefined,
      depositPercent: depositPercent.trim() ? Number(depositPercent) : undefined,
      durationMinutes: Number(durationMinutes),
      bufferBeforeMinutes: bufferBeforeMinutes.trim()
        ? Number(bufferBeforeMinutes)
        : undefined,
      bufferAfterMinutes: bufferAfterMinutes.trim()
        ? Number(bufferAfterMinutes)
        : undefined,
      minLeadTimeHours: minLeadTimeHours.trim()
        ? Number(minLeadTimeHours)
        : undefined,
      maxAdvanceDays: maxAdvanceDays.trim() ? Number(maxAdvanceDays) : undefined,
      maxPartySize: maxPartySize.trim() ? Number(maxPartySize) : undefined,
      isActive,
      isBookableOnline,
    };

    try {
      if (isEdit) {
        await updateService.mutateAsync(payload);
      } else {
        if (!activeStoreId) {
          setError("No active store selected");
          return;
        }
        await createService.mutateAsync({
          ...payload,
          imageId: payload.imageId ?? undefined,
          storeId: activeStoreId,
        });
      }
      onClose();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ??
          `Could not ${isEdit ? "update" : "create"} service — please try again.`,
      );
    }
  };

  const isPending = isEdit ? updateService.isPending : createService.isPending;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title={isEdit ? "Edit Service" : "New Service"}
          onBack={onClose}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
            <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
              {/* Dashed upload box with Change/Remove, matching blog
                  covers and collections — this used to be a small grey
                  button with an unconfirmed ✕ overlay, the only image
                  field in the app presented that way. */}
              <Text style={styles.label}>Featured Image</Text>
              {imageUrl ? (
                <View style={styles.imageFilled}>
                  <View style={styles.imagePreviewWrap}>
                    <Image
                      source={{ uri: imageUrl }}
                      style={styles.imagePreview}
                    />
                    {imageResolving && (
                      <View style={styles.imageOverlay}>
                        <ActivityIndicator size="small" color="#fff" />
                      </View>
                    )}
                  </View>
                  <View style={styles.imageActions}>
                    <Pressable
                      style={styles.imageActionBtn}
                      onPress={() => setImagePickerOpen(true)}
                      disabled={imageResolving}
                    >
                      <Feather name="camera" size={16} color={Colors.primary} />
                      <Text style={styles.imageActionText}>Change</Text>
                    </Pressable>
                    <Pressable
                      style={[
                        styles.imageActionBtn,
                        styles.imageActionBtnDestructive,
                      ]}
                      onPress={() =>
                        Alert.alert(
                          "Remove image",
                          "Are you sure you want to remove this image?",
                          [
                            { text: "Cancel", style: "cancel" },
                            {
                              text: "Remove",
                              style: "destructive",
                              onPress: () => {
                                setImageId(null);
                                setImageUrl(null);
                              },
                            },
                          ],
                        )
                      }
                      disabled={imageResolving}
                    >
                      <Feather name="trash-2" size={16} color={Colors.error} />
                      <Text
                        style={[styles.imageActionText, { color: Colors.error }]}
                      >
                        Remove
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  style={[
                    styles.uploadBox,
                    imageResolving && styles.uploadBoxDisabled,
                  ]}
                  onPress={() => setImagePickerOpen(true)}
                  disabled={imageResolving}
                >
                  {imageResolving ? (
                    <>
                      <ActivityIndicator color={Colors.primary} />
                      <Text style={styles.uploadHint}>Loading…</Text>
                    </>
                  ) : (
                    <>
                      <View style={styles.uploadIcon}>
                        <Feather name="image" size={24} color={Colors.primary} />
                      </View>
                      <Text style={styles.uploadTitle}>Add service image</Text>
                      <Text style={styles.uploadHint}>
                        Tap to choose from your photo library
                      </Text>
                    </>
                  )}
                </Pressable>
              )}

              <MediaPickerSheet
                open={imagePickerOpen}
                onClose={() => setImagePickerOpen(false)}
                onSelect={handlePickImage}
                title="Service image"
              />

              <Text style={styles.label}>Name<RequiredMark /></Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Haircut"
                placeholderTextColor={Colors.placeholder}
                autoCapitalize="words"
              />

              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={description}
                onChangeText={setDescription}
                placeholder="Optional description..."
                placeholderTextColor={Colors.placeholder}
                multiline
                numberOfLines={3}
              />

              <Text style={styles.label}>Category</Text>
              <Pressable
                style={styles.selectBtn}
                onPress={() => setCategoryPickerOpen(true)}
              >
                <Text
                  style={[
                    styles.selectBtnText,
                    !categoryId && styles.selectBtnPlaceholder,
                  ]}
                >
                  {selectedCategory ? selectedCategory.name : "No category"}
                </Text>
                <Feather
                  name="chevron-right"
                  size={16}
                  color={Colors.placeholder}
                />
              </Pressable>

              <Text style={styles.label}>Pricing Type</Text>
              <View style={styles.pillRow}>
                {PRICING_TYPES.map((pt) => (
                  <Pressable
                    key={pt.value}
                    style={[
                      styles.pill,
                      pricingType === pt.value && styles.pillActive,
                    ]}
                    onPress={() => setPricingType(pt.value)}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        pricingType === pt.value && styles.pillTextActive,
                      ]}
                    >
                      {pt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {pricingType !== "custom" && (
                <>
                  <Text style={styles.label}>Price</Text>
                  <TextInput
                    style={styles.input}
                    value={price}
                    onChangeText={setPrice}
                    placeholder="0.00"
                    placeholderTextColor={Colors.placeholder}
                    keyboardType="decimal-pad"
                  />
                </>
              )}

              <Text style={styles.label}>Price Suffix</Text>
              <TextInput
                style={styles.input}
                value={priceSuffix}
                onChangeText={setPriceSuffix}
                placeholder="e.g. /session"
                placeholderTextColor={Colors.placeholder}
              />

              <Text style={styles.label}>Deposit Percent</Text>
              <TextInput
                style={styles.input}
                value={depositPercent}
                onChangeText={setDepositPercent}
                placeholder="Optional, 0-100"
                placeholderTextColor={Colors.placeholder}
                keyboardType="number-pad"
              />

              <Text style={styles.label}>Duration (minutes)<RequiredMark /></Text>
              <TextInput
                style={styles.input}
                value={durationMinutes}
                onChangeText={setDurationMinutes}
                placeholder="60"
                placeholderTextColor={Colors.placeholder}
                keyboardType="number-pad"
              />

              <View style={styles.twoCol}>
                <View style={styles.twoColItem}>
                  <Text style={styles.label}>Buffer Before (min)</Text>
                  <TextInput
                    style={styles.input}
                    value={bufferBeforeMinutes}
                    onChangeText={setBufferBeforeMinutes}
                    placeholder="0"
                    placeholderTextColor={Colors.placeholder}
                    keyboardType="number-pad"
                  />
                </View>
                <View style={styles.twoColItem}>
                  <Text style={styles.label}>Buffer After (min)</Text>
                  <TextInput
                    style={styles.input}
                    value={bufferAfterMinutes}
                    onChangeText={setBufferAfterMinutes}
                    placeholder="0"
                    placeholderTextColor={Colors.placeholder}
                    keyboardType="number-pad"
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={styles.twoColItem}>
                  <Text style={styles.label}>Min Lead Time (hrs)</Text>
                  <TextInput
                    style={styles.input}
                    value={minLeadTimeHours}
                    onChangeText={setMinLeadTimeHours}
                    placeholder="Optional"
                    placeholderTextColor={Colors.placeholder}
                    keyboardType="number-pad"
                  />
                </View>
                <View style={styles.twoColItem}>
                  <Text style={styles.label}>Max Advance (days)</Text>
                  <TextInput
                    style={styles.input}
                    value={maxAdvanceDays}
                    onChangeText={setMaxAdvanceDays}
                    placeholder="Optional"
                    placeholderTextColor={Colors.placeholder}
                    keyboardType="number-pad"
                  />
                </View>
              </View>

              <Text style={styles.label}>Max Party Size</Text>
              <TextInput
                style={styles.input}
                value={maxPartySize}
                onChangeText={setMaxPartySize}
                placeholder="1"
                placeholderTextColor={Colors.placeholder}
                keyboardType="number-pad"
              />

              <Pressable
                style={[styles.toggleRow, isActive && styles.toggleRowActive]}
                onPress={() => setIsActive(!isActive)}
              >
                <View>
                  <Text
                    style={[
                      styles.toggleLabel,
                      isActive && styles.toggleLabelActive,
                    ]}
                  >
                    {isActive ? "Active" : "Inactive"}
                  </Text>
                  <Text style={styles.toggleDesc}>
                    {isActive
                      ? "Visible in storefront"
                      : "Hidden from storefront"}
                  </Text>
                </View>
                <View style={[styles.toggle, isActive && styles.toggleOn]}>
                  <View
                    style={[
                      styles.toggleThumb,
                      isActive && styles.toggleThumbOn,
                    ]}
                  />
                </View>
              </Pressable>

              <Pressable
                style={[
                  styles.toggleRow,
                  isBookableOnline && styles.toggleRowActive,
                ]}
                onPress={() => setIsBookableOnline(!isBookableOnline)}
              >
                <View style={styles.toggleTextWrap}>
                  <Text
                    style={[
                      styles.toggleLabel,
                      isBookableOnline && styles.toggleLabelActive,
                    ]}
                  >
                    {isBookableOnline ? "Bookable Online" : "Enquire Only"}
                  </Text>
                  <Text style={styles.toggleDesc}>
                    Off = shows as Enquire Now only
                  </Text>
                </View>
                <View
                  style={[styles.toggle, isBookableOnline && styles.toggleOn]}
                >
                  <View
                    style={[
                      styles.toggleThumb,
                      isBookableOnline && styles.toggleThumbOn,
                    ]}
                  />
                </View>
              </Pressable>

              {error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Button
                onPress={handleSave}
                loading={isPending}
                style={styles.submitBtn}
              >
                {isEdit ? "Save Changes" : "Create Service"}
              </Button>

              <View style={{ height: 40 }} />
            </ScrollView>
        </KeyboardAvoidingView>
      </View>

      {/* An ordinary sheet now, rather than the form swapping its whole
          body for a picker — a screen can put one modal over itself
          without the stacking that pattern was avoiding. */}
      <SheetModal
        visible={categoryPickerOpen}
        onClose={() => setCategoryPickerOpen(false)}
        padded={false}
        sheetStyle={{ maxHeight: "70%" }}
      >
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>Category</Text>
          <Pressable onPress={() => setCategoryPickerOpen(false)} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>
<FlatList
              data={categories}
              keyExtractor={(c) => c.id}
              ListHeaderComponent={
                <Pressable
                  style={[
                    styles.pickerRow,
                    !categoryId && styles.pickerRowActive,
                  ]}
                  onPress={() => {
                    setCategoryId(null);
                    setCategoryPickerOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerRowText,
                      !categoryId && styles.pickerRowTextActive,
                    ]}
                  >
                    No category
                  </Text>
                  {!categoryId && (
                    <Feather name="check" size={18} color={Colors.primary} />
                  )}
                </Pressable>
              }
              renderItem={({ item }) => (
                <Pressable
                  style={[
                    styles.pickerRow,
                    categoryId === item.id && styles.pickerRowActive,
                  ]}
                  onPress={() => {
                    setCategoryId(item.id);
                    setCategoryPickerOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerRowText,
                      categoryId === item.id && styles.pickerRowTextActive,
                    ]}
                  >
                    {item.name}
                  </Text>
                  {categoryId === item.id && (
                    <Feather name="check" size={18} color={Colors.primary} />
                  )}
                </Pressable>
              )}
              ListFooterComponent={<View style={{ height: 40 }} />}
            />
      </SheetModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  flex: { flex: 1 },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 24,
  },
  placeholderText: {
    fontSize: 14,
    color: Colors.foregroundMuted,
    textAlign: "center",
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 12,
  },
  pickerTitle: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
  },
  pickerSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "70%",
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  backBtn: { padding: 4 },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 16 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  inputMultiline: { height: 80, paddingTop: 12, textAlignVertical: "top" },
  // Mirrors blog-cover-image / collection-image-upload so every image
  // field in the app reads the same.
  imageFilled: { gap: 10 },
  imageActions: { flexDirection: "row", gap: 10 },
  imageActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  imageActionBtnDestructive: {
    backgroundColor: Colors.errorLight,
    borderColor: Colors.error,
  },
  imageActionText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  uploadBox: {
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
    borderRadius: 12,
    paddingVertical: 32,
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.muted,
  },
  uploadBoxDisabled: { opacity: 0.6 },
  uploadIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadTitle: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  uploadHint: { fontSize: 12, color: Colors.placeholder, textAlign: "center" },
  imagePreviewWrap: {
    height: 140,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: Colors.muted,
    position: "relative",
  },
  imagePreview: { width: "100%", height: "100%" },
  imageOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  selectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    backgroundColor: Colors.muted,
  },
  selectBtnText: { fontSize: 14, color: Colors.foreground },
  selectBtnPlaceholder: { color: Colors.placeholder },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
  },
  pillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pillText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  pillTextActive: { color: "#fff" },
  twoCol: { flexDirection: "row", gap: 12 },
  twoColItem: { flex: 1 },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toggleRowActive: {
    backgroundColor: Colors.paidBg,
    borderColor: Colors.success,
  },
  toggleTextWrap: { flex: 1, marginRight: 12 },
  toggleLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  toggleLabelActive: { color: Colors.success },
  toggleDesc: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  toggle: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.border,
    padding: 2,
    justifyContent: "center",
  },
  toggleOn: { backgroundColor: Colors.success },
  toggleThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.card,
  },
  toggleThumbOn: { alignSelf: "flex-end" },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  pickerRowActive: { backgroundColor: Colors.primaryLight },
  pickerRowText: { fontSize: 15, color: Colors.foreground },
  pickerRowTextActive: { color: Colors.primary, fontWeight: "600" },
  errorBox: {
    marginTop: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: { marginTop: 20 },
});
