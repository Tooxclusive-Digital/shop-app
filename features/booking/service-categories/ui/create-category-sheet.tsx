import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import {
  useCreateServiceCategory,
  useUpdateServiceCategory,
} from "../hooks/use-service-categories";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type { ServiceCategory } from "../types/service-category.type";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Pass to edit an existing category; omit to create a new one. */
  category?: ServiceCategory;
};

export function CreateCategorySheet({ open, onClose, category }: Props) {
  const isEdit = !!category;
  const { activeStoreId } = useStoreScope();
  const createCategory = useCreateServiceCategory();
  const updateCategory = useUpdateServiceCategory(category?.id ?? "");

  // Seeded from the record rather than synced in by an effect — the
  // caller mounts this per record, so there is nothing to sync later and
  // nothing that can land on top of what a merchant has typed.
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [sortOrder, setSortOrder] = useState(
    category?.sortOrder != null ? String(category.sortOrder) : "",
  );
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);


  const handleSave = async () => {
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    setError(null);

    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      sortOrder: sortOrder.trim() ? Number(sortOrder) : undefined,
      isActive,
    };

    try {
      if (isEdit) {
        await updateCategory.mutateAsync(payload);
      } else {
        if (!activeStoreId) {
          setError("No active store selected");
          return;
        }
        await createCategory.mutateAsync({ ...payload, storeId: activeStoreId });
      }
      onClose();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ??
          `Could not ${isEdit ? "update" : "create"} category — please try again.`,
      );
    }
  };

  const isPending = isEdit ? updateCategory.isPending : createCategory.isPending;

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.sheet}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>
              {isEdit ? "Edit Category" : "New Category"}
            </Text>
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
              placeholder="e.g. Hair Services"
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

            <Text style={styles.label}>Sort Order</Text>
            <TextInput
              style={styles.input}
              value={sortOrder}
              onChangeText={setSortOrder}
              placeholder="Optional"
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
              {isEdit ? "Save Changes" : "Create Category"}
            </Button>

            <View style={{ height: 40 }} />
          </KeyboardAwareScrollView>
        </View>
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
