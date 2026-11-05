import { View, Text, StyleSheet, Pressable } from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { UpdateTransferStatusSheet } from "./update-transfer-status-sheet";
import { Colors } from "@/shared/constants/colors";
import type { TransferListItem } from "../types/transfer.type";
import { useTransferActivity } from "../hooks/use-transfers";
import { TransferAuditList } from "./transfer-audit-list";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

const STATUS_CONFIG = {
  pending: { label: "Pending", bg: "transparent", color: Colors.warning },
  in_transit: { label: "In Transit", bg: "transparent", color: Colors.info },
  completed: { label: "Completed", bg: "transparent", color: Colors.paidText },
  cancelled: {
    label: "Cancelled",
    bg: "transparent",
    color: Colors.cancelledText,
  },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] ?? {
    label: status,
    bg: "transparent",
    color: Colors.placeholder,
  };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

type Props = {
  transfer: TransferListItem;
};

export function TransferDetailScreen({ transfer }: Props) {
  const router = useRouter();
  const contentWidth = useContentWidth();
  const [statusSheetOpen, setStatusSheetOpen] = useState(false);
  const { data: activity = [] } = useTransferActivity(transfer.id);

  const isTerminal =
    transfer.status === "completed" || transfer.status === "cancelled";

  const createdAt = transfer.createdAt
    ? new Date(transfer.createdAt).toLocaleString()
    : "—";
  const completedAt = transfer.completedAt
    ? new Date(transfer.completedAt).toLocaleString()
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader
        title="Transfer"
        right={
          !isTerminal ? (
            <View style={styles.headerActions}>
              {/* Only while pending: once stock has moved, changing the
                  item list would describe a movement that did not
                  happen. */}
              {transfer.status === "pending" ? (
                <Pressable
                  style={styles.editBtn}
                  onPress={() =>
                    router.push(
                      `/(screens)/inventory/transfers/${transfer.id}/edit`,
                    )
                  }
                  hitSlop={8}
                >
                  <Text style={styles.editBtnText}>Edit</Text>
                </Pressable>
              ) : null}

              <Pressable
                style={styles.updateBtn}
                onPress={() => setStatusSheetOpen(true)}
                hitSlop={8}
              >
                <Text style={styles.updateBtnText}>Update Status</Text>
              </Pressable>
            </View>
          ) : undefined
        }
      />

      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, contentWidth]}
        showsVerticalScrollIndicator={false}
      >
        {/* Status + route card */}
        <View style={styles.card}>
          <View style={styles.routeRow}>
            <View style={styles.routeLocation}>
              <Text style={styles.routeLocationLabel}>From</Text>
              <Text style={styles.routeLocationName}>
                {transfer.fromLocationName ?? "—"}
              </Text>
            </View>

            <View style={styles.routeArrow}>
              <Feather
                name="arrow-right"
                size={20}
                color={Colors.placeholder}
              />
            </View>

            <View style={[styles.routeLocation, styles.routeLocationRight]}>
              <Text style={styles.routeLocationLabel}>To</Text>
              <Text style={styles.routeLocationName}>
                {transfer.toLocationName ?? "—"}
              </Text>
            </View>
          </View>

          <View style={styles.statusRow}>
            <StatusBadge status={transfer.status} />
            {!isTerminal && (
              <Pressable
                style={styles.updateBtnInline}
                onPress={() => setStatusSheetOpen(true)}
              >
                <Feather
                  name="edit-2"
                  size={14}
                  color={Colors.primary}
                />
                <Text style={styles.updateBtnInlineText}>Update</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Details card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Details</Text>
          <InfoRow label="Created" value={createdAt} />
          {completedAt && (
            <>
              <View style={styles.divider} />
              <InfoRow label="Completed" value={completedAt} />
            </>
          )}
          {transfer.reference && (
            <>
              <View style={styles.divider} />
              <InfoRow label="Reference" value={transfer.reference} />
            </>
          )}
          <View style={styles.divider} />
          <InfoRow
            label="Items"
            value={`${transfer.itemsCount} item${transfer.itemsCount !== 1 ? "s" : ""}`}
          />
          <View style={styles.divider} />
          <InfoRow
            label="Total Qty"
            value={String(transfer.totalQuantity ?? 0)}
          />
          {transfer.notes && (
            <>
              <View style={styles.divider} />
              <InfoRow label="Notes" value={transfer.notes} />
            </>
          )}
        </View>

        {/* Items card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Items ({transfer.items?.length ?? 0})
          </Text>

          {(transfer.items ?? []).length === 0 ? (
            <Text style={styles.emptyText}>No items</Text>
          ) : (
            (transfer.items ?? []).map((item, index) => (
              <View key={item.id}>
                <View style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName} numberOfLines={1}>
                      {item.productName ?? "Product"}
                      {item.variantTitle ? ` · ${item.variantTitle}` : ""}
                    </Text>
                    {item.sku && (
                      <Text style={styles.itemSku}>SKU: {item.sku}</Text>
                    )}
                  </View>
                  <View style={styles.itemQty}>
                    <Text style={styles.itemQtyLabel}>Qty</Text>
                    <Text style={styles.itemQtyValue}>{item.quantity}</Text>
                  </View>
                </View>
                {index < (transfer.items?.length ?? 0) - 1 && (
                  <View style={styles.itemDivider} />
                )}
              </View>
            ))
          )}
        </View>

        {activity.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Audit Trail</Text>
            <TransferAuditList
              activity={activity}
              fromLocationName={transfer.fromLocationName}
              toLocationName={transfer.toLocationName}
            />
          </View>
        )}

        <View style={{ height: 40 }} />
      </KeyboardAwareScrollView>

      <UpdateTransferStatusSheet
        open={statusSheetOpen}
        onClose={() => setStatusSheetOpen(false)}
        transfer={transfer}
      />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 12 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  editBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  editBtnText: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  cardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 12,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  routeLocation: { flex: 1 },
  routeLocationRight: { alignItems: "flex-end" },
  routeLocationLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  routeLocationName: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
  },
  routeArrow: {
    paddingHorizontal: 12,
    alignItems: "center",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    paddingTop: 12,
  },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: "600" },
  updateBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  updateBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primary,
  },
  updateBtnInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: Colors.primaryLight,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  updateBtnInlineText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.primary,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  infoLabel: { fontSize: 13, color: Colors.placeholder },
  infoValue: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foreground,
    flex: 1,
    textAlign: "right",
    marginLeft: 16,
  },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 12,
  },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  itemSku: { fontSize: 11, color: Colors.placeholder, marginTop: 2 },
  itemQty: { alignItems: "center" },
  itemQtyLabel: {
    fontSize: 9,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
  },
  itemQtyValue: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.foreground,
    marginTop: 2,
  },
  itemDivider: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginLeft: 0,
  },
  emptyText: { fontSize: 13, color: Colors.placeholder },
});
