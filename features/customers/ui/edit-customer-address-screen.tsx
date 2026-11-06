import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useContentWidth } from "@/shared/ui/content-container";
import { BackBar } from "@/shared/ui/back-bar";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useGetCustomerDetail } from "../hooks/use-customers";
import { AddressForm } from "./address-form";

/**
 * One of the customer's addresses on its own page, or a new one without
 * an addressId (redesign, 2026-11-06: tap an address row to edit it).
 * Saving or cancelling goes back.
 */
export function EditCustomerAddressScreen({
  customerId,
  addressId,
}: {
  customerId: string;
  addressId?: string;
}) {
  const contentWidth = useContentWidth();
  const { data: customer, isLoading } = useGetCustomerDetail(customerId);
  const address = addressId
    ? (customer?.addresses?.find((a) => a.id === addressId) ?? null)
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <BackBar />
        <KeyboardAwareScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title} accessibilityRole="header">
            {addressId ? "Address" : "New address"}
          </Text>
          {isLoading || !customer ? (
            <ActivityIndicator color={Colors.primary} style={styles.loading} />
          ) : addressId && !address ? (
            <Text style={styles.missing}>This address has been removed.</Text>
          ) : (
            <AddressForm
              key={address?.id ?? "new"}
              customerId={customerId}
              address={address}
              onSaved={() => router.back()}
              onCancel={() => router.back()}
            />
          )}
        </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
  title: {
    fontSize: 22,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: Colors.foreground,
  },
  loading: { marginTop: 40 },
  missing: { marginTop: 16, fontSize: 15, color: Colors.foregroundMuted },
});
