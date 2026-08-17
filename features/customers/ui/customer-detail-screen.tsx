import {
  View,
  Text,
  ScrollView,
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
import { EditCustomerDetailsSheet } from "./edit-customer-details-sheet";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useCustomerPermissions } from "../hooks/use-customer-permissions";
import { CustomerAddress } from "../types/admin-customer.type";
import { AddressSheet } from "./address-sheet";
import { format } from "date-fns";
import { SkeletonDetailCard, SkeletonProfileCard } from "@/shared/ui/skeleton";
import { CustomerActionsMenuSheet } from "./customer-actions-menu-sheet";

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
  const [editOpen, setEditOpen] = useState(false);
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useCustomerPermissions(permissions);
  const [addressSheetOpen, setAddressSheetOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(
    null,
  );

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const fullName = customer
    ? [customer.firstName, customer.lastName].filter(Boolean).join(" ") || "—"
    : "—";
  const headerTitle = customer
    ? fullName !== "—"
      ? fullName
      : customer.email
    : "";
  const isSubscriber = customer?.entityType === "subscriber";

  const moreMenuItems: { label: string; icon: keyof typeof Feather.glyphMap; onPress: () => void }[] = [];
  if (canUpdate) {
    moreMenuItems.push({
      label: "Edit Details",
      icon: "edit-2",
      onPress: () => setEditOpen(true),
    });
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title={headerTitle}
          right={
            customer && !isSubscriber ? (
              <Pressable
                hitSlop={8}
                style={styles.roundBackBtn}
                onPress={() => setMoreMenuOpen(true)}
              >
                <Feather
                  name="more-horizontal"
                  size={20}
                  color={Colors.foreground}
                />
              </Pressable>
            ) : undefined
          }
        />

        {isLoading ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <SkeletonProfileCard />
            <SkeletonDetailCard rows={5} />
            <SkeletonDetailCard rows={3} />
          </ScrollView>
        ) : !customer ? (
          <View style={styles.loadingBox}>
            <Feather name="users" size={48} color={Colors.border} />
            <Text style={styles.errorTitle}>Customer not found</Text>
            <Pressable style={styles.backBtn2} onPress={() => router.back()}>
              <Text style={styles.backBtn2Text}>Go back</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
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
                  {(
                    customer.firstName?.[0] ??
                    customer.email?.[0] ??
                    "?"
                  ).toUpperCase()}
                </Text>
              </View>
              <Text style={styles.profileName}>{fullName}</Text>
              <Text style={styles.profileEmail}>{customer.email}</Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      customer.isActive !== false
                        ? Colors.paidBg
                        : Colors.cancelledBg,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    {
                      color:
                        customer.isActive !== false
                          ? Colors.paidText
                          : Colors.cancelledText,
                    },
                  ]}
                >
                  {customer.isActive !== false ? "Active" : "Inactive"}
                </Text>
              </View>
            </View>

            {/* Details card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Details</Text>
              <InfoRow label="Email" value={customer.email} />
              <View style={styles.divider} />
              <InfoRow label="Phone" value={customer.phone ?? "—"} />
              <View style={styles.divider} />
              <InfoRow
                label="Company"
                value={customer.addresses?.[0]?.companyName ?? "—"}
              />
              <View style={styles.divider} />
              <InfoRow
                label="Marketing"
                value={customer.marketingOptIn ? "Opted in" : "No"}
              />
              <View style={styles.divider} />
              <InfoRow
                label="Created"
                value={
                  customer.createdAt
                    ? format(new Date(customer.createdAt), "PP")
                    : "—"
                }
              />
            </View>

            {/* Addresses */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>
                  Addresses ({customer.addresses?.length ?? 0})
                </Text>
                {!isSubscriber && canUpdate && (
                  <Pressable
                    style={styles.addBtn}
                    onPress={() => {
                      setEditingAddress(null);
                      setAddressSheetOpen(true);
                    }}
                  >
                    <Feather name="plus" size={16} color={Colors.primary} />
                    <Text style={styles.addBtnText}>Add</Text>
                  </Pressable>
                )}
              </View>

              {(customer.addresses?.length ?? 0) === 0 ? (
                <Text style={styles.emptyText}>
                  {isSubscriber
                    ? "Subscribers don't have addresses on file."
                    : "No addresses yet."}
                </Text>
              ) : (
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
                      setAddressSheetOpen(true);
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
                    <Text style={styles.addressLine}>
                      {((addr as any).addressee ??
                        [addr.firstName, addr.lastName]
                          .filter(Boolean)
                          .join(" ")) ||
                        "—"}
                    </Text>
                    {(addr as any).companyName && (
                      <Text style={styles.addressCompany}>
                        {(addr as any).companyName}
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
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
        )}

        {customer && (
          <>
            <CustomerActionsMenuSheet
              open={moreMenuOpen}
              onClose={() => setMoreMenuOpen(false)}
              title={fullName !== "—" ? fullName : customer.email}
              items={moreMenuItems}
            />

            <EditCustomerDetailsSheet
              open={editOpen}
              onClose={() => setEditOpen(false)}
              customer={customer}
            />

            <AddressSheet
              open={addressSheetOpen}
              onClose={() => {
                setAddressSheetOpen(false);
                setEditingAddress(null);
              }}
              customerId={customerId}
              address={editingAddress}
            />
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
  statusBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 12, fontWeight: "600" },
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
  addressCompany: {
    fontSize: 12,
    color: Colors.placeholder,
    fontStyle: "italic",
  },
});
