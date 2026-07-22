import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useEffect } from "react";
import { Feather } from "@expo/vector-icons";
import {
  useUpdateCollection,
  useGetCollections,
} from "../hooks/use-collections";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { Collection } from "../types/collection.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  open: boolean;
  onClose: () => void;
  collection: Collection;
};

export function EditCollectionSheet({ open, onClose, collection }: Props) {
  const updateCollection = useUpdateCollection(collection.id);
  const { data: allCollections = [] } = useGetCollections();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [parentId, setParentId] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [parentPickerOpen, setParentPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Parent options — exclude self
  const parentOptions = allCollections.filter((c) => c.id !== collection.id);

  useEffect(() => {
    if (open) {
      setName(collection.name ?? "");
      setDescription((collection as any).description ?? "");
      setMetaTitle((collection as any).metaTitle ?? "");
      setMetaDescription((collection as any).metaDescription ?? "");
      setParentId(collection.parentId ?? null);
      setIsActive(collection.isActive ?? true);
      setError(null);
    }
  }, [open, collection]);

  const handleSave = async () => {
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    setError(null);
    try {
      await updateCollection.mutateAsync({
        name: name.trim(),
        description: description.trim() || null,
        parentId,
        isActive,
        metaTitle: metaTitle.trim() || null,
        metaDescription: metaDescription.trim() || null,
      } as any);
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not update collection — please try again.");
    }
  };

  const selectedParent = parentOptions.find((c) => c.id === parentId);

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (parentPickerOpen) setParentPickerOpen(false);
        else onClose();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.sheet}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => {
            if (parentPickerOpen) setParentPickerOpen(false);
            else onClose();
          }}
        />

        {parentPickerOpen ? (
          <View style={styles.pickerSheet}>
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
          </View>
        ) : (
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>Edit Collection</Text>
              <Pressable onPress={onClose} hitSlop={8}>
                <Feather name="x" size={22} color={Colors.placeholder} />
              </Pressable>
            </View>

            <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
              {/* Basic info */}
              <Text style={styles.sectionLabel}>Basic Information</Text>

              <Text style={styles.label}>Name *</Text>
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
  title: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  body: { padding: 16 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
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
