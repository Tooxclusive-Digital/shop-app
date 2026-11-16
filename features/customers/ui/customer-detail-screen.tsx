import {
  View,
  Text,
  StyleSheet,
  Pressable,
  RefreshControl,
  Linking,
} from "react-native";
import { useCallback } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { format } from "date-fns";
import { useGetCustomerDetail } from "../hooks/use-customers";
import { Colors } from "@/shared/constants/colors";
import { useContentWidth } from "@/shared/ui/content-container";
import { BackBar } from "@/shared/ui/back-bar";
import { SectionHeading } from "@/shared/ui/section-heading";
import { KeyValueRow } from "@/shared/ui/key-value-row";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useCustomerPermissions } from "../hooks/use-customer-permissions";
import {
  customerEmail,
  type CustomerAddress,
} from "../types/admin-customer.type";
import { contactName, customerName, sameName } from "../lib/customer-name";
import { SkeletonDetailCard, SkeletonProfileCard } from "@/shared/ui/skeleton";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useStoreCredit } from "../store-credit/use-store-credit";

/** "Add", muted, for an empty field someone can fill in. */
function Empty({ label = "Add" }: { label?: string }) {
  return <Text style={styles.empty}>{label}</Text>;
}

function addressLine(a: CustomerAddress) {
  return (
    [a.line1, a.city, a.state?.replace(/_/g, " ")].filter(Boolean).join(", ") ||
    a.country ||
    "—"
  );
}

function addressLabel(a: CustomerAddress) {
  if (a.label) return a.label;
  if (a.isDefaultBilling && a.isDefaultShipping) return "Billing and shipping";
  if (a.isDefaultBilling) return "Billing";
  if (a.isDefaultShipping) return "Shipping";
  return "Address";
}

/**
 * A customer, read first (redesign, 2026-11-06): who they are, how to
 * reach them, then their details and addresses as rows. Tapping a row
 * opens its form on a page of its own (details, or one address), in
 * place of both forms open on this page.
 */
export function CustomerDetailScreen({ customerId }: { customerId: string }) {
  const contentWidth = useContentWidth();
  const {
    data: customer,
    isLoading,
    refetch,
  } = useGetCustomerDetail(customerId);
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useCustomerPermissions(permissions);
  const { fromMinor } = useFormatMoney();
  // A newsletter subscriber can't hold credit; nobody who can't read it
  // sees the section.
  const isSubscriberRow = customer?.entityType === "subscriber";
  const { data: credit, isError: creditError } = useStoreCredit(
    isSubscriberRow ? null : customerId,
  );

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // The detail endpoint returns billingEmail/loginEmail, never a plain
  // `email`.
  const email = customer ? customerEmail(customer) : "";
  // The name invoices print (admin #96), with the company and the contact
  // underneath when they say something the name doesn't.
  const fullName = customer ? customerName({ ...customer, email }) : "—";
  const contact = customer ? contactName(customer) : "";
  const subline = customer
    ? [
        customer.companyName && !sameName(customer.companyName, fullName)
          ? customer.companyName
          : null,
        contact && !sameName(contact, fullName) ? contact : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
  const initials =
    fullName !== "—"
      ? fullName
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0])
          .join("")
          .toUpperCase()
      : "?";
  const isSubscriber = customer?.entityType === "subscriber";
  const editable = !isSubscriber && canUpdate;
  const editDetails = editable
    ? () => router.push(`/(screens)/customers/${customerId}/details` as any)
    : undefined;
  const addresses = customer?.addresses ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.contentColumn, contentWidth]}>
        <BackBar />

        {isLoading ? (
          <KeyboardAwareScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <SkeletonProfileCard />
            <SkeletonDetailCard rows={5} />
          </KeyboardAwareScrollView>
        ) : !customer ? (
          <View style={styles.loadingBox}>
            <Feather name="users" size={48} color={Colors.border} />
            <Text style={styles.errorTitle}>Customer not found</Text>
            <Pressable style={styles.backBtn2} onPress={() => router.back()}>
              <Text style={styles.backBtn2Text}>Go back</Text>
            </Pressable>
          </View>
        ) : (
          <KeyboardAwareScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={false}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
          >
            <View style={styles.head}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
              <View style={styles.headText}>
                <Text style={styles.name} accessibilityRole="header">
                  {fullName}
                </Text>
                {!!subline && <Text style={styles.subline}>{subline}</Text>}
              </View>
            </View>

            {(customer.phone || email) && (
              <View style={styles.contactRow}>
                {!!customer.phone && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.contactBtn,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => Linking.openURL(`tel:${customer.phone}`)}
                    accessibilityRole="button"
                  >
                    <Feather name="phone" size={16} color={Colors.foreground} />
                    <Text style={styles.contactText}>Call</Text>
                  </Pressable>
                )}
                {!!email && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.contactBtn,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => Linking.openURL(`mailto:${email}`)}
                    accessibilityRole="button"
                  >
                    <Feather name="mail" size={16} color={Colors.foreground} />
                    <Text style={styles.contactText}>Email</Text>
                  </Pressable>
                )}
              </View>
            )}

            <View style={styles.section}>
              <SectionHeading
                title="Details"
                action={
                  editDetails ? { label: "Edit", onPress: editDetails } : undefined
                }
              />
              <View>
                <KeyValueRow
                  label="Display name"
                  value={fullName}
                  onPress={editDetails}
                />
                {!isSubscriber && (
                  <>
                    <KeyValueRow
                      label="Company"
                      value={customer.companyName || <Empty />}
                      onPress={editDetails}
                    />
                    <KeyValueRow
                      label="Contact"
                      value={contact || <Empty />}
                      onPress={editDetails}
                    />
                  </>
                )}
                <KeyValueRow
                  label="Email"
                  value={email || <Empty />}
                  onPress={editDetails}
                />
                {!isSubscriber && (
                  <>
                    <KeyValueRow
                      label="Phone"
                      value={customer.phone || <Empty />}
                      onPress={editDetails}
                    />
                    <KeyValueRow
                      label="Tax ID"
                      value={customer.taxId || <Empty />}
                      onPress={editDetails}
                    />
                    <KeyValueRow
                      label="Promotional emails"
                      value={customer.marketingOptIn ? "Yes" : "No"}
                      onPress={editDetails}
                    />
                    <KeyValueRow
                      label="Status"
                      value={customer.isActive === false ? "Inactive" : "Active"}
                      onPress={editDetails}
                    />
                  </>
                )}
                <KeyValueRow
                  label="Created"
                  value={
                    customer.createdAt
                      ? format(new Date(customer.createdAt), "d MMM yyyy")
                      : "—"
                  }
                  last
                />
              </View>
            </View>

            {!isSubscriber && !creditError && (
              <View style={styles.section}>
                <SectionHeading title="Store credit" />
                <KeyValueRow
                  label="Balance"
                  value={
                    credit ? fromMinor(credit.balanceMinor, credit.currency) : "—"
                  }
                  onPress={() =>
                    router.push(
                      `/(screens)/customers/${customerId}/store-credit` as any,
                    )
                  }
                  accessibilityLabel="Store credit balance and history"
                  last
                />
              </View>
            )}

            {!isSubscriber && (
              <View style={styles.section}>
                <SectionHeading
                  title="Addresses"
                  action={
                    editable
                      ? {
                          label: "Add",
                          onPress: () =>
                            router.push(
                              `/(screens)/customers/${customerId}/address` as any,
                            ),
                        }
                      : undefined
                  }
                />
                {addresses.length === 0 ? (
                  <Text style={styles.none}>No addresses yet.</Text>
                ) : (
                  <View>
                    {addresses.map((a, i) => (
                      <KeyValueRow
                        key={a.id}
                        label={addressLabel(a)}
                        value={addressLine(a)}
                        accessibilityLabel={`Edit ${addressLabel(a).toLowerCase()} address`}
                        onPress={
                          editable
                            ? () =>
                                router.push({
                                  pathname:
                                    "/(screens)/customers/[id]/address",
                                  params: { id: customerId, addressId: a.id },
                                } as any)
                            : undefined
                        }
                        last={i === addresses.length - 1}
                      />
                    ))}
                  </View>
                )}
              </View>
            )}
          </KeyboardAwareScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 40,
    gap: 24,
  },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    marginTop: 12,
  },
  backBtn2: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  backBtn2Text: { fontSize: 14, fontWeight: "600", color: "#fff" },
  head: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 18, fontWeight: "600", color: Colors.foregroundMuted },
  headText: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: 20, fontWeight: "600", color: Colors.foreground },
  subline: { fontSize: 13, color: Colors.foregroundMuted },
  contactRow: { flexDirection: "row", gap: 8, marginTop: -8 },
  contactBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  contactText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  pressed: { opacity: 0.6 },
  section: { gap: 4 },
  empty: { fontSize: 15, fontWeight: "500", color: Colors.placeholder },
  none: { paddingVertical: 8, fontSize: 14, color: Colors.foregroundMuted },
});
