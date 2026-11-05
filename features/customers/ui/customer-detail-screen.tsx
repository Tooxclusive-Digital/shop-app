import {
  View,
  Text,
  StyleSheet,
  Pressable,
  RefreshControl,
} from "react-native";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetCustomerDetail } from "../hooks/use-customers";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { CustomerDetailsForm } from "./customer-details-form";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useCustomerPermissions } from "../hooks/use-customer-permissions";
import {
  customerEmail,
  type CustomerAddress,
} from "../types/admin-customer.type";
import { AddressForm } from "./address-form";
import { contactName, customerName, sameName } from "../lib/customer-name";
import { format } from "date-fns";
import { SkeletonDetailCard, SkeletonProfileCard } from "@/shared/ui/skeleton";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export function CustomerDetailScreen({ customerId }: { customerId: string }) {
  const contentWidth = useContentWidth();
  const {
    data: customer,
    isLoading,
    refetch,
  } = useGetCustomerDetail(customerId);
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useCustomerPermissions(permissions);
  // The simple case is one address or none — and there the form IS the
  // section: prefilled when there is something to change, blank when
  // there is not. Only a customer with several needs a read view to pick
  // from first. Mirrors admin's CustomerAddressesCard.
  const addressCount = customer?.addresses?.length ?? 0;
  const simpleAddresses = addressCount <= 1;
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(
    null,
  );

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // The detail endpoint returns billingEmail/loginEmail, never a plain
  // `email` — reading customer.email gave undefined everywhere.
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
  const headerTitle = customer ? fullName : "";
  const isSubscriber = customer?.entityType === "subscriber";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title={headerTitle}
        />

        {isLoading ? (
          <KeyboardAwareScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <SkeletonProfileCard />
            <SkeletonDetailCard rows={5} />
            <SkeletonDetailCard rows={3} />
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
            {/* Avatar + name */}
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(fullName !== "—" ? fullName[0] : "?").toUpperCase()}
                </Text>
              </View>
              <Text style={styles.profileName}>{fullName}</Text>
              {!!subline && (
                <Text style={styles.profileEmail}>{subline}</Text>
              )}
              <Text style={styles.profileEmail}>{email}</Text>
            </View>

            {/* Details card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Details</Text>
              {/* Email and Created stay read-only — neither is editable
                  here. Everything that is, is a field rather than a row
                  with an Edit button hidden in a menu above it. */}
              <InfoRow label="Email" value={email} />
              <View style={styles.divider} />
              {!!customer.taxId && (
                <>
                  <InfoRow label="Tax ID" value={customer.taxId} />
                  <View style={styles.divider} />
                </>
              )}
              <InfoRow
                label="Created"
                value={
                  customer.createdAt
                    ? format(new Date(customer.createdAt), "PP")
                    : "—"
                }
              />

              {!isSubscriber && canUpdate && (
                <View style={styles.detailsFormWrap}>
                  <CustomerDetailsForm
                    key={customer.id}
                    customer={customer}
                  />
                </View>
              )}
            </View>

            {/* Addresses */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>
                  Addresses ({customer.addresses?.length ?? 0})
                </Text>
                {!isSubscriber && canUpdate && !simpleAddresses && (
                  <Pressable
                    style={styles.addBtn}
                    onPress={() => {
                      setEditingAddress(null);
                      setAddressFormOpen(true);
                    }}
                  >
                    <Feather name="plus" size={16} color={Colors.primary} />
                    <Text style={styles.addBtnText}>Add</Text>
                  </Pressable>
                )}
              </View>

              {/* The read view is only for choosing between several. With
                  one address the form below already shows every field, so
                  listing it above would print the same thing twice. */}
              {addressCount === 0 ? (
                <Text style={styles.emptyText}>
                  {isSubscriber
                    ? "Subscribers don't have addresses on file."
                    : !canUpdate
                      ? "No addresses yet."
                      : ""}
                </Text>
              ) : simpleAddresses && !isSubscriber && canUpdate ? null : (
                customer.addresses?.map((addr, i) => (
                  <Pressable
                    key={addr.id}
                    style={[
                      styles.addressBlock,
                      i < (customer.addresses?.length ?? 0) - 1 &&
                        styles.addressBorder,
                    ]}
                    disabled={isSubscriber || !canUpdate}
                    onPress={() => {
                      setEditingAddress(addr);
                      setAddressFormOpen(true);
                    }}
                  >
                    <View style={styles.addressHeader}>
                      {addr.label && (
                        <Text style={styles.addressLabel}>{addr.label}</Text>
                      )}
                      {!isSubscriber && (
                        <Feather
                          name="edit-2"
                          size={16}
                          color={Colors.placeholder}
                        />
                      )}
                    </View>
                    {/* Attention, as admin's address card: older
                        addresses only have a name on the address. */}
                    {!!(
                      addr.addressee ||
                      addr.firstName ||
                      addr.lastName
                    ) && (
                      <Text style={styles.addressLine}>
                        Attn:{" "}
                        {addr.addressee ??
                          [addr.firstName, addr.lastName]
                            .filter(Boolean)
                            .join(" ")}
                      </Text>
                    )}
                    {addr.line1 && (
                      <Text style={styles.addressLine}>{addr.line1}</Text>
                    )}
                    {(addr.city || addr.state) && (
                      <Text style={styles.addressLine}>
                        {[addr.city, addr.state?.replace(/_/g, " ")]
                          .filter(Boolean)
                          .join(", ")}
                      </Text>
                    )}
                    {addr.country && (
                      <Text style={styles.addressLine}>{addr.country}</Text>
                    )}
                    <View style={styles.addressBadges}>
                      {addr.isDefaultShipping && (
                        <View style={styles.addrBadge}>
                          <Text style={styles.addrBadgeText}>
                            Default shipping
                          </Text>
                        </View>
                      )}
                      {addr.isDefaultBilling && (
                        <View
                          style={[styles.addrBadge, styles.addrBadgeSecondary]}
                        >
                          <Text style={styles.addrBadgeText}>
                            Default billing
                          </Text>
                        </View>
                      )}
                    </View>
                  </Pressable>
                ))
              )}

              {/* The form itself, inline. Open by default when there is
                  nothing to pick from, so the common one-address case is
                  a single screen rather than a list you must tap into.
                  Keyed on the address so switching which one is being
                  edited remounts it and re-seeds every field. */}
              {!isSubscriber &&
                canUpdate &&
                (simpleAddresses || addressFormOpen) && (
                  <View style={styles.addressFormWrap}>
                    <AddressForm
                      key={editingAddress?.id ?? "new"}
                      customerId={customerId}
                      address={
                        editingAddress ??
                        (simpleAddresses
                          ? (customer.addresses?.[0] ?? null)
                          : null)
                      }
                      onSaved={() => {
                        setAddressFormOpen(false);
                        setEditingAddress(null);
                      }}
                      onCancel={
                        simpleAddresses
                          ? undefined
                          : () => {
                              setAddressFormOpen(false);
                              setEditingAddress(null);
                            }
                      }
                    />
                  </View>
                )}
            </View>

            <View style={{ height: 40 }} />
          </KeyboardAwareScrollView>
        )}

        {customer && (
          <>

          </>
        )}
      </View>
        </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  errorTitle: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  backBtn2: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  backBtn2Text: { fontSize: 14, fontWeight: "600", color: "#fff" },
  roundBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, gap: 12 },
  profileCard: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    alignItems: "center",
    gap: 8,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.border,
  },
  avatarText: { fontSize: 24, fontWeight: "600", color: Colors.primary },
  profileName: { fontSize: 18, fontWeight: "600", color: Colors.foreground },
  profileEmail: { fontSize: 13, color: Colors.placeholder },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  infoLabel: { fontSize: 13, color: Colors.placeholder },
  infoValue: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foreground,
    flex: 1,
    textAlign: "right",
  },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
  addressBlock: { paddingVertical: 10, gap: 3 },
  detailsFormWrap: {
    marginTop: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  addressFormWrap: {
    marginTop: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  addressBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  addressLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
  },
  addressLine: { fontSize: 14, color: Colors.foreground },
  addressBadges: { flexDirection: "row", gap: 6, marginTop: 4 },
  addrBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: Colors.paidBg,
    borderRadius: 6,
  },
  addrBadgeSecondary: { backgroundColor: Colors.muted },
  addrBadgeText: { fontSize: 10, fontWeight: "600", color: Colors.foreground },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: Colors.primaryLight,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  addBtnText: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  addressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  emptyText: { fontSize: 13, color: Colors.placeholder },
});
