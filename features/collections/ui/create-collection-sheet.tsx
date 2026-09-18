import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  FlatList,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import {
  useCreateCollection,
  useGetCollections,
} from "../hooks/use-collections";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Called with the new collection's id right after a successful create —
   * lets a caller (e.g. the product-edit category picker) auto-select it
   * instead of leaving the merchant to find and tap it themselves. */
  onCreated?: (id: string) => void;
};

export function CreateCollectionSheet({ open, onClose, onCreated }: Props) {
  const createCollection = useCreateCollection();
  const { data: collections = [] } = useGetCollections();

  // No reset effect: edit-product-screen mounts this only while open, so
  // closing discards the state and the next open starts blank.
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentId, setParentId] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [parentPickerOpen, setParentPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const handleSave = async () => {
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    setError(null);
    try {
      const created = await createCollection.mutateAsync({
        name: name.trim(),
        description: description.trim() || null,
        parentId,
        isActive,
      });
      if (created?.id) onCreated?.(created.id);
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not create collection — please try again.");
    }
  };

  const selectedParent = collections.find((c) => c.id === parentId);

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
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (parentPickerOpen) setParentPickerOpen(false);
          else onClose();
        }}
      />
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.sheet}
      >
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
              data={collections}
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
              <Text style={styles.title}>New Collection</Text>
              <Pressable onPress={onClose} hitSlop={8}>
                <Feather name="x" size={22} color={Colors.placeholder} />
              </Pressable>
            </View>

            <KeyboardAwareScrollView style={styles.body} keyboardShouldPersistTaps="handled">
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

              <Text style={styles.label}>Parent Collection</Text>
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

              {/* Active toggle */}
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

              {error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Button
                onPress={handleSave}
                loading={createCollection.isPending}
                style={styles.submitBtn}
              >
                Create Collection
              </Button>

              <View style={{ height: 40 }} />
            </KeyboardAwareScrollView>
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
