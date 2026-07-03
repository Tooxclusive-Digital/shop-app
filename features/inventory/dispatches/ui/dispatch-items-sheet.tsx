import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useGetDispatch } from "../hooks/use-dispatches";
import { Colors } from "@/shared/constants/colors";
import { formatMoneyNGN } from "@/shared/utils/format-naira";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string | null;
  orderNumber?: string | null;
  currency?: string | null;
};

export function DispatchItemsSheet({
  open,
  onClose,
  orderId,
  orderNumber,
  currency,
}: Props) {
  const { data: dispatch, isLoading } = useGetDispatch(open ? orderId : null);

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>
              {orderNumber ? `#${orderNumber}` : "Order Items"}
            </Text>
            {dispatch && !isLoading && (
              <View style={styles.metaRow}>
                <View
                  style={[
                    styles.statusBadge,
                    dispatch.status === "dispatched"
                      ? styles.statusDispatched
                      : dispatch.status === "cancelled"
                        ? styles.statusCancelled
                        : styles.statusPending,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      dispatch.status === "dispatched"
                        ? styles.statusDispatchedText
                        : dispatch.status === "cancelled"
                          ? styles.statusCancelledText
                          : styles.statusPendingText,
                    ]}
                  >
                    {dispatch.status}
                  </Text>
                </View>
                {dispatch.customerName && (
                  <Text style={styles.metaCustomer} numberOfLines={1}>
                    {dispatch.customerName}
                  </Text>
                )}
                {dispatch.total && (
                  <Text style={styles.metaTotal}>
                    {formatMoneyNGN(
                      Number(dispatch.total),
                      dispatch.currency ?? currency ?? "NGN",
                    )}
                  </Text>
                )}
              </View>
            )}
          </View>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : !dispatch ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No dispatch data found.</Text>
          </View>
        ) : !dispatch.items?.length ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No items found.</Text>
          </View>
        ) : (
          <FlatList
            data={dispatch.items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            renderItem={({ item }) => (
              <View style={styles.itemRow}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={2}>
                    {item.name}
                  </Text>
                  {item.sku && <Text style={styles.itemSku}>{item.sku}</Text>}
                </View>
                <View style={styles.itemRight}>
                  <Text style={styles.itemQty}>×{item.quantity}</Text>
                  {item.unitPrice && (
                    <Text style={styles.itemPrice}>
                      {formatMoneyNGN(
                        Number(item.unitPrice),
                        dispatch.currency ?? "NGN",
                      )}
                    </Text>
                  )}
                </View>
              </View>
            )}
            ListFooterComponent={
              dispatch.note ? (
                <View style={styles.noteBox}>
                  <Text style={styles.noteText}>{dispatch.note}</Text>
                </View>
              ) : (
                <View style={{ height: 40 }} />
              )
            }
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "80%",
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
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  headerLeft: { flex: 1, marginRight: 12 },
  title: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
    flexWrap: "wrap",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPending: { backgroundColor: Colors.warningLight },
  statusDispatched: { backgroundColor: Colors.paidBg },
  statusCancelled: { backgroundColor: Colors.cancelledBg },
  statusText: { fontSize: 11, fontWeight: "600" },
  statusPendingText: { color: Colors.warning },
  statusDispatchedText: { color: Colors.paidText },
  statusCancelledText: { color: Colors.cancelledText },
  metaCustomer: { fontSize: 12, color: Colors.placeholder, flex: 1 },
  metaTotal: { fontSize: 12, fontWeight: "600", color: Colors.foreground },
  loadingBox: { padding: 48, alignItems: "center" },
  emptyBox: { padding: 48, alignItems: "center" },
  emptyText: { fontSize: 14, color: Colors.placeholder },
  listContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 },
  separator: { height: 1, backgroundColor: Colors.borderFaint },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  itemSku: {
    fontSize: 11,
    color: Colors.placeholder,
    fontFamily: "monospace",
    marginTop: 2,
  },
  itemRight: { alignItems: "flex-end", gap: 2 },
  itemQty: { fontSize: 14, fontWeight: "700", color: Colors.foreground },
  itemPrice: { fontSize: 11, color: Colors.placeholder },
  noteBox: {
    margin: 16,
    padding: 12,
    backgroundColor: Colors.muted,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noteText: { fontSize: 12, color: Colors.placeholder },
});
