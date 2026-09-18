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
  useCreateServiceAddon,
  useUpdateServiceAddon,
} from "../hooks/use-service-addons";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type { ServiceAddon } from "../types/service-addon.type";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Pass an existing add-on to edit it in place; omit to create a new one. */
  addon?: ServiceAddon;
};

export function ServiceAddonFormSheet({ open, onClose, addon }: Props) {
  const { activeStoreId, activeStoreCurrency } = useStoreScope();
  const createAddon = useCreateServiceAddon();
  const updateAddon = useUpdateServiceAddon(addon?.id ?? "");
  const isEdit = Boolean(addon);

  // Seeded from the record rather than synced in by an effect — the
  // caller mounts this per record, so there is nothing to sync later and
  // nothing that can land on top of what a merchant has typed.
  const [name, setName] = useState(addon?.name ?? "");
  const [description, setDescription] = useState(addon?.description ?? "");
  const [price, setPrice] = useState(
    addon ? (addon.priceMinor / 100).toString() : "",
  );
  const [sortOrder, setSortOrder] = useState(
    addon?.sortOrder != null ? String(addon.sortOrder) : "",
  );
  const [isActive, setIsActive] = useState(addon?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);


  const handleSave = async () => {
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    const priceValue = parseFloat(price);
    if (!price.trim() || Number.isNaN(priceValue) || priceValue < 0) {
      setError("Enter a valid price");
      return;
    }
    setError(null);

    const priceMinor = Math.round(priceValue * 100);
    const sortOrderValue = sortOrder.trim() ? parseInt(sortOrder, 10) : undefined;

    try {
      if (isEdit && addon) {
        await updateAddon.mutateAsync({
          name: name.trim(),
          description: description.trim() || undefined,
          priceMinor,
          sortOrder: sortOrderValue,
          isActive,
        });
      } else {
        await createAddon.mutateAsync({
          storeId: activeStoreId ?? "",
          name: name.trim(),
          description: description.trim() || undefined,
          priceMinor,
          sortOrder: sortOrderValue,
          isActive,
        });
      }
      onClose();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ??
          `Could not ${isEdit ? "update" : "create"} add-on — please try again.`,
      );
    }
  };

  const isPending = createAddon.isPending || updateAddon.isPending;

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.sheet}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>{isEdit ? "Edit Add-on" : "New Add-on"}</Text>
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
              placeholder="e.g. Deep Conditioning"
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

            <Text style={styles.label}>
              Price ({activeStoreCurrency ?? ""}) *
            </Text>
            <TextInput
              style={styles.input}
              value={price}
              onChangeText={setPrice}
              placeholder="0.00"
              placeholderTextColor={Colors.placeholder}
              keyboardType="decimal-pad"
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
                <Text style={[styles.toggleLabel, isActive && styles.toggleLabelActive]}>
                  {isActive ? "Active" : "Inactive"}
                </Text>
                <Text style={styles.toggleDesc}>
                  {isActive ? "Available at checkout" : "Hidden from checkout"}
                </Text>
              </View>
              <View style={[styles.toggle, isActive && styles.toggleOn]}>
                <View style={[styles.toggleThumb, isActive && styles.toggleThumbOn]} />
              </View>
            </Pressable>

            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <Button onPress={handleSave} loading={isPending} style={styles.submitBtn}>
              {isEdit ? "Save Changes" : "Create Add-on"}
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
