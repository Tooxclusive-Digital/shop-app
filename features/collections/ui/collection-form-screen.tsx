import {
  View,
  ActivityIndicator,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { useContentWidth } from "@/shared/ui/content-container";
import { Feather } from "@expo/vector-icons";
import {
  useUpdateCollection,
  useCreateCollection,
  useGetCollections,
} from "../hooks/use-collections";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { Collection } from "../types/collection.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";

type Props = {
  /** Omit to create; pass an id to edit. */
  collectionId?: string;
};

/**
 * One form for creating and editing a collection.
 *
 * Was two sheets that differed only in which mutation they called and two
 * SEO fields create omitted — 856 lines for the same form twice.
 *
 * The create *sheet* still exists for one caller: the product editor
 * creates a collection inline and auto-selects it, and navigating away
 * from a half-edited product to do that would lose the edit.
 */
export function CollectionFormScreen({ collectionId }: Props) {
  const isEdit = !!collectionId;
  const { data: allCollections = [], isLoading } = useGetCollections();
  const collection = useMemo(
    () =>
      isEdit
        ? allCollections.find((c: Collection) => c.id === collectionId)
        : undefined,
    [allCollections, collectionId, isEdit],
  );

  if (isEdit && !collection) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        <WashHeader title="Collection" onBack={() => router.back()} />
        <View style={styles.placeholder}>
          {isLoading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <Text style={styles.placeholderText}>
              That collection no longer exists.
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <CollectionForm
      collectionId={collectionId}
      collection={collection}
      allCollections={allCollections}
    />
  );
}

function CollectionForm({
  collectionId,
  collection,
  allCollections,
}: {
  collectionId?: string;
  collection?: Collection;
  allCollections: Collection[];
}) {
  const contentWidth = useContentWidth();
  const onClose = () => router.back();
  const isEdit = !!collectionId;
  const updateCollection = useUpdateCollection(collectionId ?? "");
  const createCollection = useCreateCollection();

  // Seeded from the record rather than synced in by an effect.
  const [name, setName] = useState(collection?.name ?? "");
  const [description, setDescription] = useState(
    (collection as any)?.description ?? "",
  );
  const [metaTitle, setMetaTitle] = useState(
    (collection as any)?.metaTitle ?? "",
  );
  const [metaDescription, setMetaDescription] = useState(
    (collection as any)?.metaDescription ?? "",
  );
  const [parentId, setParentId] = useState<string | null>(
    collection?.parentId ?? null,
  );
  const [isActive, setIsActive] = useState(collection?.isActive ?? true);
  const [parentPickerOpen, setParentPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Parent options — exclude self
  // A collection can't be its own parent; on create there is nothing to
  // exclude yet.
  const parentOptions = allCollections.filter(
    (c: Collection) => c.id !== collectionId,
  );


  const handleSave = async () => {
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        parentId,
        isActive,
        metaTitle: metaTitle.trim() || null,
        metaDescription: metaDescription.trim() || null,
      } as any;
      if (isEdit) await updateCollection.mutateAsync(payload);
      else await createCollection.mutateAsync(payload);
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ??
          `Could not ${isEdit ? "update" : "create"} collection — please try again.`);
    }
  };

  const selectedParent = parentOptions.find((c) => c.id === parentId);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title={isEdit ? "Edit Collection" : "New Collection"}
          onBack={onClose}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
            <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
              {/* Basic info */}
              <Text style={styles.sectionLabel}>Basic Information</Text>

              <Text style={styles.label}>Name<RequiredMark /></Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Summer Collection"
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

              {/* Status */}
              <Text style={styles.sectionLabel}>Status</Text>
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

              {/* Parent */}
              <Text style={styles.sectionLabel}>Parent Collection</Text>
              <Pressable
                style={styles.selectBtn}
                onPress={() => setParentPickerOpen(true)}
              >
                <Text
                  style={[
                    styles.selectBtnText,
                    !parentId && styles.selectBtnPlaceholder,
                  ]}
                >
                  {selectedParent ? selectedParent.name : "No parent"}
                </Text>
                <Feather
                  name="chevron-right"
                  size={16}
                  color={Colors.placeholder}
                />
              </Pressable>

              {/* SEO */}
              <Text style={styles.sectionLabel}>SEO</Text>

              <Text style={styles.label}>Meta Title</Text>
              <TextInput
                style={styles.input}
                value={metaTitle}
                onChangeText={setMetaTitle}
                placeholder="Optional"
                placeholderTextColor={Colors.placeholder}
              />

              <Text style={styles.label}>Meta Description</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={metaDescription}
                onChangeText={setMetaDescription}
                placeholder="Optional"
                placeholderTextColor={Colors.placeholder}
                multiline
                numberOfLines={3}
              />

              {error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Button
                onPress={handleSave}
                loading={updateCollection.isPending}
                style={styles.submitBtn}
              >
                Save Changes
              </Button>

              <View style={{ height: 40 }} />
            </ScrollView>
        </KeyboardAvoidingView>
      </View>

      {/* An ordinary sheet, rather than the form swapping its whole body
          for a picker. */}
      <SheetModal
        visible={parentPickerOpen}
        onClose={() => setParentPickerOpen(false)}
        padded={false}
        sheetStyle={{ maxHeight: "70%" }}
      >
            <View style={styles.handle} />
            <View style={styles.header}>
              <Pressable
                onPress={() => setParentPickerOpen(false)}
                hitSlop={8}
                style={styles.backBtn}
              >
                <Feather
                  name="arrow-left"
                  size={20}
                  color={Colors.foreground}
                />
              </Pressable>
              <Text style={styles.title}>Parent Collection</Text>
              <View style={{ width: 28 }} />
            </View>
            <FlatList
              data={parentOptions}
              keyExtractor={(c) => c.id}
              getItemLayout={(_, i) => ({
                length: 52,
                offset: 52 * i,
                index: i,
              })}
              ListHeaderComponent={
                <Pressable
                  style={[
                    styles.pickerRow,
                    !parentId && styles.pickerRowActive,
                  ]}
                  onPress={() => {
                    setParentId(null);
                    setParentPickerOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerRowText,
                      !parentId && styles.pickerRowTextActive,
                    ]}
                  >
                    No parent
                  </Text>
                  {!parentId && (
                    <Feather
                      name="check"
                      size={18}
                      color={Colors.primary}
                    />
                  )}
                </Pressable>
              }
              renderItem={({ item }) => (
                <Pressable
                  style={[
                    styles.pickerRow,
                    parentId === item.id && styles.pickerRowActive,
                  ]}
                  onPress={() => {
                    setParentId(item.id);
                    setParentPickerOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerRowText,
                      parentId === item.id && styles.pickerRowTextActive,
                    ]}
                  >
                    {item.name}
                  </Text>
                  {parentId === item.id && (
                    <Feather
                      name="check"
                      size={18}
                      color={Colors.primary}
                    />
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
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "92%",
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
  sectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 20,
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    marginBottom: 6,
    marginTop: 12,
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
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
