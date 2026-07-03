import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetCustomerDetail } from "../hooks/use-customers";
import { Colors } from "@/shared/constants/colors";
import { EditCustomerDetailsSheet } from "./edit-customer-details-sheet";
import { CustomerAddress } from "../types/admin-customer.type";
import { AddressSheet } from "./address-sheet";
import { format } from "date-fns";
import { SkeletonDetailCard, SkeletonProfileCard } from "@/shared/ui/skeleton";
import { ScreenHeader } from "@/shared/ui/screen-header";

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export function CustomerDetailScreen({ customerId }: { customerId: string }) {
  const {
    data: customer,
    isLoading,
    refetch,
  } = useGetCustomerDetail(customerId);
  const [editOpen, setEditOpen] = useState(false);
  const [addressSheetOpen, setAddressSheetOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(
    null,
  );

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  if (isLoading) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: Colors.card }}
        edges={["top"]}
      >
        <ScreenHeader title="" />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <SkeletonProfileCard />
          <SkeletonDetailCard rows={5} />
          <SkeletonDetailCard rows={3} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!customer) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: Colors.background }}
        edges={["top"]}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={22} color={Colors.foreground} />
          </Pressable>
        </View>
        <View style={styles.loadingBox}>
          <Ionicons name="people-outline" size={48} color={Colors.border} />
          <Text style={styles.errorTitle}>Customer not found</Text>
          <Pressable style={styles.backBtn2} onPress={() => router.back()}>
            <Text style={styles.backBtn2Text}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const fullName =
    [customer.firstName, customer.lastName].filter(Boolean).join(" ") || "—";

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: Colors.background }}
      edges={["top"]}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={22} color={Colors.foreground} />
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {fullName !== "—" ? fullName : customer.email}
          </Text>
          <Pressable
            hitSlop={8}
            style={styles.moreBtn}
            onPress={() => {
              Alert.alert(
                fullName !== "—" ? fullName : customer.email,
                "Choose an action",
                [
                  { text: "Edit Details", onPress: () => setEditOpen(true) },
                  { text: "Cancel", style: "cancel" },
                ],
              );
            }}
          >
            <Ionicons
              name="ellipsis-horizontal"
              size={20}
              color={Colors.foreground}
            />
          </Pressable>
        </View>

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
                {(customer.firstName?.[0] ?? customer.email[0]).toUpperCase()}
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
              <Pressable
                style={styles.addBtn}
                onPress={() => {
                  setEditingAddress(null);
                  setAddressSheetOpen(true);
                }}
              >
                <Ionicons name="add" size={16} color={Colors.primary} />
                <Text style={styles.addBtnText}>Add</Text>
              </Pressable>
            </View>

            {(customer.addresses?.length ?? 0) === 0 ? (
              <Text style={styles.emptyText}>No addresses yet.</Text>
            ) : (
              customer.addresses?.map((addr, i) => (
                <Pressable
                  key={addr.id}
                  style={[
                    styles.addressBlock,
                    i < (customer.addresses?.length ?? 0) - 1 &&
                      styles.addressBorder,
                  ]}
                  onPress={() => {
                    setEditingAddress(addr);
                    setAddressSheetOpen(true);
                  }}
                >
                  <View style={styles.addressHeader}>
                    {addr.label && (
                      <Text style={styles.addressLabel}>{addr.label}</Text>
                    )}
                    <Ionicons
                      name="create-outline"
                      size={16}
                      color={Colors.placeholder}
                    />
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
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  errorTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  backBtn2: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  backBtn2Text: { fontSize: 14, fontWeight: "600", color: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
    color: Colors.foreground,
  },
  moreBtn: { padding: 4 },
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
  avatarText: { fontSize: 24, fontWeight: "700", color: Colors.primary },
  profileName: { fontSize: 18, fontWeight: "700", color: Colors.foreground },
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
    fontWeight: "700",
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
    fontSize: 13,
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
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
  },
  addressLine: { fontSize: 13, color: Colors.foreground },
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
