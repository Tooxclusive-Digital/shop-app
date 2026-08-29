import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  FlatList,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useEffect } from "react";
import { Feather } from "@expo/vector-icons";
import { useCreateService, useUpdateService } from "../hooks/use-services";
import { useServiceCategories } from "@/features/booking/service-categories/hooks/use-service-categories";
import { MediaPickerSheet } from "@/features/media/ui/media-picker-sheet";
import { useServiceImageUpload } from "../hooks/use-service-image-upload";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type { Service, ServicePricingType } from "../types/service.type";
import type { MediaFile } from "@/features/media/types/media.type";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Pass to edit an existing service; omit to create a new one. */
  service?: Service;
};

const PRICING_TYPES: { value: ServicePricingType; label: string }[] = [
  { value: "flat", label: "Flat" },
  { value: "perPerson", label: "Per person" },
  { value: "fromPrice", label: "From price" },
  { value: "custom", label: "Custom" },
];

export function ServiceFormSheet({ open, onClose, service }: Props) {
  const isEdit = !!service;
  const { activeStoreId } = useStoreScope();
  const createService = useCreateService();
  const updateService = useUpdateService(service?.id ?? "");
  const { data: categories = [] } = useServiceCategories();
  const { resolveFromPicker, resolving: imageResolving } =
    useServiceImageUpload();

  const [imageId, setImageId] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [pricingType, setPricingType] = useState<ServicePricingType>("flat");
  const [price, setPrice] = useState("");
  const [priceSuffix, setPriceSuffix] = useState("");
  const [depositPercent, setDepositPercent] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [bufferBeforeMinutes, setBufferBeforeMinutes] = useState("0");
  const [bufferAfterMinutes, setBufferAfterMinutes] = useState("0");
  const [minLeadTimeHours, setMinLeadTimeHours] = useState("");
  const [maxAdvanceDays, setMaxAdvanceDays] = useState("");
  const [maxPartySize, setMaxPartySize] = useState("1");
  const [isActive, setIsActive] = useState(true);
  const [isBookableOnline, setIsBookableOnline] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setImageId(service?.imageId ?? null);
    setImageUrl(service?.imageUrl ?? null);
    setName(service?.name ?? "");
    setDescription(service?.description ?? "");
    setCategoryId(service?.categoryId ?? null);
    setPricingType(service?.pricingType ?? "flat");
    setPrice(
      service?.priceMinor != null ? (service.priceMinor / 100).toFixed(2) : "",
    );
    setPriceSuffix(service?.priceSuffix ?? "");
    setDepositPercent(
      service?.depositPercent != null ? String(service.depositPercent) : "",
    );
    setDurationMinutes(
      service?.durationMinutes != null ? String(service.durationMinutes) : "60",
    );
    setBufferBeforeMinutes(String(service?.bufferBeforeMinutes ?? 0));
    setBufferAfterMinutes(String(service?.bufferAfterMinutes ?? 0));
    setMinLeadTimeHours(
      service?.minLeadTimeHours != null ? String(service.minLeadTimeHours) : "",
    );
    setMaxAdvanceDays(
      service?.maxAdvanceDays != null ? String(service.maxAdvanceDays) : "",
    );
    setMaxPartySize(
      service?.maxPartySize != null ? String(service.maxPartySize) : "1",
    );
    setIsActive(service?.isActive ?? true);
    setIsBookableOnline(service?.isBookableOnline ?? true);
    setError(null);
  }, [open, service]);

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
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (categoryPickerOpen) setCategoryPickerOpen(false);
        else onClose();
      }}
    >
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (categoryPickerOpen) setCategoryPickerOpen(false);
          else onClose();
        }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.sheet}
      >
        {categoryPickerOpen ? (
          <View style={styles.pickerSheet}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Pressable
                onPress={() => setCategoryPickerOpen(false)}
                hitSlop={8}
                style={styles.backBtn}
              >
                <Feather name="arrow-left" size={20} color={Colors.foreground} />
              </Pressable>
              <Text style={styles.title}>Category</Text>
              <View style={{ width: 28 }} />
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
          </View>
        ) : (
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>
                {isEdit ? "Edit Service" : "New Service"}
              </Text>
              <Pressable onPress={onClose} hitSlop={8}>
                <Feather name="x" size={22} color={Colors.placeholder} />
              </Pressable>
            </View>

            <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
              <Text style={styles.label}>Featured Image</Text>
              {imageUrl ? (
                <View style={styles.imagePreviewWrap}>
                  <Image source={{ uri: imageUrl }} style={styles.imagePreview} />
                  {imageResolving && (
                    <View style={styles.imageOverlay}>
                      <ActivityIndicator size="small" color="#fff" />
                    </View>
                  )}
                  <Pressable
                    style={styles.imageRemoveBtn}
                    onPress={() => {
                      setImageId(null);
                      setImageUrl(null);
                    }}
                    hitSlop={8}
                  >
                    <Feather name="x" size={14} color="#fff" />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  style={styles.imagePickBtn}
                  onPress={() => setImagePickerOpen(true)}
                  disabled={imageResolving}
                >
                  {imageResolving ? (
                    <ActivityIndicator size="small" color={Colors.placeholder} />
                  ) : (
                    <>
                      <Feather name="image" size={20} color={Colors.placeholder} />
                      <Text style={styles.imagePickText}>Choose image</Text>
                    </>
                  )}
                </Pressable>
              )}
              {imageUrl && (
                <Pressable
                  onPress={() => setImagePickerOpen(true)}
                  disabled={imageResolving}
                  style={styles.imageReplaceBtn}
                >
                  <Text style={styles.imageReplaceText}>
                    {imageResolving ? "Loading…" : "Replace image"}
                  </Text>
                </Pressable>
              )}

              <MediaPickerSheet
                open={imagePickerOpen}
                onClose={() => setImagePickerOpen(false)}
                onSelect={handlePickImage}
                title="Service image"
              />

              <Text style={styles.label}>Name *</Text>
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

              <Text style={styles.label}>Duration (minutes) *</Text>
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
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
  imagePickBtn: {
    height: 140,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.border,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: Colors.muted,
  },
  imagePickText: { fontSize: 12, color: Colors.placeholder },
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
  imageRemoveBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  imageReplaceBtn: { alignSelf: "flex-start", marginTop: 8 },
  imageReplaceText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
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
