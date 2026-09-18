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
import { useCreateResource, useUpdateResource } from "../hooks/use-resources";
import { useServices } from "@/features/booking/services/hooks/use-services";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type { BookingResourceWithServices } from "../types/resource.type";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Pass an existing resource (with its assigned service ids) to edit; omit to create a new one. */
  resource?: BookingResourceWithServices;
};

export function ResourceFormSheet({ open, onClose, resource }: Props) {
  const { activeStoreId } = useStoreScope();
  const createResource = useCreateResource();
  const updateResource = useUpdateResource(resource?.id ?? "");
  const { data: services = [] } = useServices();
  const isEdit = Boolean(resource);

  // Seeded from the record rather than synced in by an effect — the
  // caller mounts this per record, so there is nothing to sync later and
  // nothing that can land on top of what a merchant has typed.
  const [name, setName] = useState(resource?.name ?? "");
  const [role, setRole] = useState(resource?.role ?? "");
  const [timezone, setTimezone] = useState(resource?.timezone ?? "");
  const [isActive, setIsActive] = useState(resource?.isActive ?? true);
  const [serviceIds, setServiceIds] = useState<string[]>(
    resource?.serviceIds ?? [],
  );
  const [servicesPickerOpen, setServicesPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const toggleService = (id: string) => {
    setServiceIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    setError(null);

    try {
      if (isEdit && resource) {
        await updateResource.mutateAsync({
          name: name.trim(),
          role: role.trim() || undefined,
          timezone: timezone.trim() || undefined,
          isActive,
          serviceIds,
        });
      } else {
        await createResource.mutateAsync({
          storeId: activeStoreId ?? "",
          name: name.trim(),
          role: role.trim() || undefined,
          timezone: timezone.trim() || undefined,
          isActive,
          serviceIds,
        });
      }
      onClose();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ??
          `Could not ${isEdit ? "update" : "create"} staff member — please try again.`,
      );
    }
  };

  const isPending = createResource.isPending || updateResource.isPending;

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (servicesPickerOpen) setServicesPickerOpen(false);
        else onClose();
      }}
    >
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (servicesPickerOpen) setServicesPickerOpen(false);
          else onClose();
        }}
      />
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.sheet}
      >
        {servicesPickerOpen ? (
          <View style={styles.pickerSheet}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Pressable
                onPress={() => setServicesPickerOpen(false)}
                hitSlop={8}
                style={styles.backBtn}
              >
                <Feather name="arrow-left" size={20} color={Colors.foreground} />
              </Pressable>
              <Text style={styles.title}>Services</Text>
              <View style={{ width: 28 }} />
            </View>
            <FlatList
              data={services}
              keyExtractor={(s) => s.id}
              renderItem={({ item }) => {
                const checked = serviceIds.includes(item.id);
                return (
                  <Pressable
                    style={styles.pickerRow}
                    onPress={() => toggleService(item.id)}
                  >
                    <Text
                      style={[
                        styles.pickerRowText,
                        checked && styles.pickerRowTextActive,
                      ]}
                    >
                      {item.name}
                    </Text>
                    <View style={[styles.checkbox, checked && styles.checkboxOn]}>
                      {checked && (
                        <Feather name="check" size={14} color="#fff" />
                      )}
                    </View>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No services yet</Text>
              }
              ListFooterComponent={<View style={{ height: 40 }} />}
            />
          </View>
        ) : (
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>{isEdit ? "Edit Staff" : "New Staff"}</Text>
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
                placeholder="e.g. Jordan Lee"
                placeholderTextColor={Colors.placeholder}
                autoCapitalize="words"
              />

              <Text style={styles.label}>Role</Text>
              <TextInput
                style={styles.input}
                value={role}
                onChangeText={setRole}
                placeholder="e.g. Stylist"
                placeholderTextColor={Colors.placeholder}
                autoCapitalize="words"
              />

              <Text style={styles.label}>Timezone</Text>
              <TextInput
                style={styles.input}
                value={timezone}
                onChangeText={setTimezone}
                placeholder="e.g. Africa/Lagos"
                placeholderTextColor={Colors.placeholder}
                autoCapitalize="none"
              />

              <Text style={styles.label}>Services</Text>
              <Pressable
                style={styles.selectBtn}
                onPress={() => setServicesPickerOpen(true)}
              >
                <Text
                  style={[
                    styles.selectBtnText,
                    serviceIds.length === 0 && styles.selectBtnPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {serviceIds.length === 0
                    ? "No services selected"
                    : `${serviceIds.length} service${serviceIds.length !== 1 ? "s" : ""} selected`}
                </Text>
                <Feather name="chevron-right" size={16} color={Colors.placeholder} />
              </Pressable>

              <Pressable
                style={[styles.toggleRow, isActive && styles.toggleRowActive]}
                onPress={() => setIsActive(!isActive)}
              >
                <View>
                  <Text style={[styles.toggleLabel, isActive && styles.toggleLabelActive]}>
                    {isActive ? "Active" : "Inactive"}
                  </Text>
                  <Text style={styles.toggleDesc}>
                    {isActive ? "Can be booked" : "Hidden from booking"}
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
                {isEdit ? "Save Changes" : "Create Staff"}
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
  selectBtnText: { flex: 1, fontSize: 14, color: Colors.foreground },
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
  pickerRowText: { fontSize: 15, color: Colors.foreground },
  pickerRowTextActive: { color: Colors.primary, fontWeight: "600" },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  emptyText: {
    textAlign: "center",
    color: Colors.placeholder,
    fontSize: 13,
    paddingVertical: 24,
  },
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
