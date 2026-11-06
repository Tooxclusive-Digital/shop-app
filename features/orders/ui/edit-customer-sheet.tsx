import { customerName, sameName } from "@/features/customers/lib/customer-name";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useUpdateOrderCustomerShipping } from "../hooks/use-update-order-customer-shipping";
import { Button } from "@/shared/ui/button";
import {
  useCustomerSearch,
  type CustomerSearchRow,
} from "../hooks/use-customer-search";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Leave out with onPick, for an order that doesn't exist yet. */
  orderId?: string;
  storeId: string | null;
  initialCustomerId?: string;
  /** Pick mode: hand the customer back instead of saving it on an order
   * (the New order screen). */
  onPick?: (customer: CustomerSearchRow) => void;
};

export function EditCustomerSheet({
  open,
  onClose,
  orderId,
  storeId,
  initialCustomerId,
  onPick,
}: Props) {
  const updateCustomerShipping = useUpdateOrderCustomerShipping();
  // No reset effect: order-detail-screen mounts this only while open, so
  // both this and the search box below are discarded on close.
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    initialCustomerId ?? "",
  );
  const {
    data: customers = [],
    isLoading,
    search,
    setSearch,
  } = useCustomerSearch(open ? storeId : null);


  const handleSave = async () => {
    if (!selectedCustomerId) return;
    if (onPick) {
      const picked = customers.find((c) => c.id === selectedCustomerId);
      if (picked) onPick(picked);
      onClose();
      return;
    }
    if (!orderId) return;
    try {
      await updateCustomerShipping.mutateAsync({
        orderId,
        customerId: selectedCustomerId,
      });
      onClose();
    } catch (e: any) {
      // error handled by mutation
    }
  };

  const selected = customers.find((c) => c.id === selectedCustomerId);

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
          <Text style={styles.title}>Choose a customer</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <View style={styles.body}>
          {/* Search */}
          <View style={styles.searchBox}>
            <Feather
              name="search"
              size={16}
              color={Colors.placeholder}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name or email..."
              placeholderTextColor={Colors.placeholder}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {isLoading && (
              <ActivityIndicator size="small" color={Colors.primary} />
            )}
          </View>

          {/* Selected indicator */}
          {selected && (
            <View style={styles.selectedBox}>
              <Feather
                name="check-circle"
                size={16}
                color={Colors.primary}
              />
              <Text style={styles.selectedText}>
                {customerName(selected)} · {selected.email}
              </Text>
            </View>
          )}

        </View>

        {/* Customer list: scrolls between the search and the footer. */}
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.customerList}
          keyboardShouldPersistTaps="handled"
        >
          {customers.map((c) => {
            const isSelected = c.id === selectedCustomerId;
            const name = customerName(c);
            // The company too, as admin's picker, when it isn't just
            // the name again.
            const company =
              c.companyName && !sameName(c.companyName, name)
                ? c.companyName
                : null;
            return (
              <Pressable
                key={c.id}
                style={({ pressed }) => [
                  styles.customerRow,
                  pressed && styles.pressed,
                ]}
                onPress={() => setSelectedCustomerId(c.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
              >
                <View style={styles.customerAvatar}>
                  <Text style={styles.customerAvatarText}>
                    {(name[0] ?? "?").toUpperCase()}
                  </Text>
                </View>
                <View style={styles.customerInfo}>
                  <Text style={styles.customerName}>{name}</Text>
                  <Text style={styles.customerEmail}>
                    {[company, c.email].filter(Boolean).join(" · ")}
                  </Text>
                </View>
                {isSelected && (
                  <Feather
                    name="check-circle"
                    size={20}
                    color={Colors.primary}
                  />
                )}
              </Pressable>
            );
          })}
          {!isLoading && customers.length === 0 && (
            <Text style={styles.empty}>No customers found.</Text>
          )}
        </ScrollView>

        {/* Fixed footer, as Add products: white, above the list. */}
        <View style={styles.footer}>
          <Button
            onPress={handleSave}
            loading={updateCustomerShipping.isPending}
            disabled={!selectedCustomerId}
          >
            {onPick ? "Use this customer" : "Save customer"}
          </Button>
        </View>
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
  body: { padding: 16, gap: 12 },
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
  selectedBox: { flexDirection: "row", alignItems: "center", gap: 8 },
  selectedText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "600",
    flex: 1,
  },
  list: { flexShrink: 1 },
  customerList: { paddingHorizontal: 16, paddingBottom: 8 },
  customerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 58,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  pressed: { opacity: 0.6 },
  customerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  customerAvatarText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  customerInfo: { flex: 1 },
  customerName: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  customerEmail: { fontSize: 13, color: Colors.foregroundMuted },
  empty: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
    padding: 16,
  },
  footer: {
    padding: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.card,
  },
});
