import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useState, useEffect } from "react";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCreateQuote } from "../hooks/use-quotes";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useCustomerSearch } from "../../orders/hooks/use-customer-search";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function CreateQuoteSheet({ open, onClose }: Props) {
  const { activeStoreId } = useStoreScope();
  const createQuote = useCreateQuote();

  const [customerId, setCustomerId] = useState<string | null>(null);
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const {
    data: customers = [],
    isLoading: customersLoading,
    search: customerSearch,
    setSearch: setCustomerSearch,
  } = useCustomerSearch(open ? activeStoreId : null);

  useEffect(() => {
    if (!open) {
      setCustomerId(null);
      setCustomerPickerOpen(false);
      setCustomerName("");
      setCustomerEmail("");
      setCustomerNote("");
      setError(null);
    }
  }, [open]);

  // Picking a customer always syncs name/email to that customer's real
  // record — switching to a different customer must update the fields,
  // not leave the previous pick's values behind. Clearing back to "No
  // customer" leaves whatever's typed as-is, since the merchant may still
  // want free-text details.
  const handleSelectCustomer = (id: string) => {
    setCustomerId(id);
    setCustomerPickerOpen(false);
    const c = customers.find((x) => x.id === id);
    if (!c) return;
    const name = [c.firstName, c.lastName].filter(Boolean).join(" ");
    setCustomerName(name || "");
    setCustomerEmail(c.email ?? "");
  };

  const handleCreate = async () => {
    if (!customerName.trim()) {
      setError("Customer name is required");
      return;
    }
    if (!customerEmail.trim()) {
      setError("Customer email is required");
      return;
    }

    setError(null);
    try {
      const created = await createQuote.mutateAsync({
        storeId: activeStoreId ?? "",
        customerId,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerNote: customerNote.trim() || null,
        items: [],
        meta: { isAdmin: true },
      });
      onClose();
      router.push(`/quotes/${created.id}` as any);
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not create quote — please try again.");
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      keyboardAvoiding
      padded={false}
      showHandle={true}
      sheetStyle={{ maxHeight: "85%" }}
    >
<View style={styles.header}>
          <Text style={styles.title}>Create Quote</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Customer (optional)</Text>
          <Pressable
            style={styles.pickerToggle}
            onPress={() => setCustomerPickerOpen((v) => !v)}
          >
            <Text style={styles.pickerToggleText} numberOfLines={1}>
              {customerId
                ? (() => {
                    const c = customers.find((x) => x.id === customerId);
                    if (!c) return "Selected customer";
                    const name = [c.firstName, c.lastName]
                      .filter(Boolean)
                      .join(" ");
                    return name || c.email;
                  })()
                : "Link an existing customer"}
            </Text>
            <Feather
              name={customerPickerOpen ? "chevron-up" : "chevron-down"}
              size={18}
              color={Colors.placeholder}
            />
          </Pressable>

          {customerPickerOpen && (
            <View style={styles.customerPicker}>
              <View style={styles.searchBox}>
                <Feather name="search" size={16} color={Colors.placeholder} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by name or email..."
                  placeholderTextColor={Colors.placeholder}
                  value={customerSearch}
                  onChangeText={setCustomerSearch}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {customersLoading && (
                  <ActivityIndicator size="small" color={Colors.primary} />
                )}
              </View>

              {customerId && (
                <Pressable
                  style={styles.clearCustomerRow}
                  onPress={() => setCustomerId(null)}
                >
                  <Feather name="x-circle" size={14} color={Colors.error} />
                  <Text style={styles.clearCustomerText}>
                    Clear selected customer
                  </Text>
                </Pressable>
              )}

              <View style={styles.customerList}>
                {customers.map((c) => {
                  const isSelected = customerId === c.id;
                  const name =
                    [c.firstName, c.lastName].filter(Boolean).join(" ") ||
                    "—";
                  return (
                    <Pressable
                      key={c.id}
                      style={[
                        styles.customerOption,
                        isSelected && styles.customerOptionActive,
                      ]}
                      onPress={() => handleSelectCustomer(c.id)}
                    >
                      <View style={styles.customerOptionRow}>
                        <View>
                          <Text
                            style={[
                              styles.customerOptionLabel,
                              isSelected && styles.customerOptionLabelActive,
                            ]}
                          >
                            {name}
                          </Text>
                          <Text style={styles.customerOptionEmail}>
                            {c.email}
                          </Text>
                        </View>
                        {isSelected && (
                          <Feather
                            name="check-circle"
                            size={16}
                            color={Colors.primary}
                          />
                        )}
                      </View>
                    </Pressable>
                  );
                })}
                {!customersLoading && customers.length === 0 && (
                  <Text style={styles.emptyText}>No customers found.</Text>
                )}
              </View>
            </View>
          )}

          <Text style={styles.hint}>
            Link this quote to an existing customer, or leave blank and just
            fill in their details below.
          </Text>

          <Text style={styles.label}>Customer Name</Text>
          <TextInput
            style={styles.input}
            value={customerName}
            onChangeText={setCustomerName}
            placeholder="John Smith"
            placeholderTextColor={Colors.placeholder}
            autoCapitalize="words"
          />

          <Text style={styles.label}>Customer Email</Text>
          <TextInput
            style={styles.input}
            value={customerEmail}
            onChangeText={setCustomerEmail}
            placeholder="customer@email.com"
            placeholderTextColor={Colors.placeholder}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>Note (optional)</Text>
          <TextInput
            style={[styles.input, styles.inputMultiline]}
            value={customerNote}
            onChangeText={setCustomerNote}
            placeholder="Any additional notes..."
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
            onPress={handleCreate}
            loading={createQuote.isPending}
            style={styles.submitBtn}
          >
            Create Quote
          </Button>

          <View style={{ height: 20 }} />
        </ScrollView>
      </SheetModal>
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
    marginBottom: 8,
    marginTop: 16,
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
  inputMultiline: {
    height: 88,
    paddingTop: 12,
    textAlignVertical: "top",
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
  hint: { fontSize: 12, color: Colors.placeholder, marginTop: 6 },
  pickerToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
  },
  pickerToggleText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
  },
  customerPicker: { marginTop: 10, gap: 10 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.muted,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  clearCustomerRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  clearCustomerText: { fontSize: 12, color: Colors.error, fontWeight: "600" },
  customerList: { gap: 8 },
  customerOption: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  customerOptionActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  customerOptionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  customerOptionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  customerOptionLabelActive: { color: Colors.primary },
  customerOptionEmail: {
    fontSize: 12,
    color: Colors.placeholder,
    marginTop: 2,
  },
  emptyText: { fontSize: 13, color: Colors.placeholder, padding: 8 },
});
