import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useContentWidth } from "@/shared/ui/content-container";
import { BackBar } from "@/shared/ui/back-bar";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useGetCustomerDetail } from "../hooks/use-customers";
import { CustomerDetailsForm } from "./customer-details-form";

/**
 * The customer's details form on its own page, opened from a details row
 * on the customer (redesign, 2026-11-06: tap a row to edit, rather than
 * the form open on the customer page). Saving goes back.
 */
export function EditCustomerDetailsScreen({
  customerId,
}: {
  customerId: string;
}) {
  const contentWidth = useContentWidth();
  const { data: customer, isLoading } = useGetCustomerDetail(customerId);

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
            Customer details
          </Text>
          {isLoading || !customer ? (
            <ActivityIndicator color={Colors.primary} style={styles.loading} />
          ) : (
            <CustomerDetailsForm
              key={customer.id}
              customer={customer}
              onSaved={() => router.back()}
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
});
