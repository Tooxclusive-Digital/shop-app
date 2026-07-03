import {
  View,
  Text,
  StyleSheet,
  Image,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { useState, useCallback, useRef } from "react";
import DraggableFlatList, {
  RenderItemParams,
  ScaleDecorator,
} from "react-native-draggable-flatlist";
import { Ionicons } from "@expo/vector-icons";
import { useReorderCollectionProducts } from "../hooks/use-reorder-collection-products";
import { Colors } from "@/shared/constants/colors";

export type CollectionProductRow = {
  id: string;
  name: string;
  status: "draft" | "active" | "archived" | string;
  imageUrl?: string | null;
  pinned?: boolean | null;
  position?: number | null;
};

const INITIAL_SHOW = 5;

function normalizePositions(items: CollectionProductRow[]) {
  return items.map((it, idx) => ({ ...it, position: idx + 1 }));
}

function StatusBadge({ status }: { status: string }) {
  const s = (status ?? "").toLowerCase();
  const bg =
    s === "active"
      ? Colors.paidBg
      : s === "draft"
        ? Colors.muted
        : Colors.cancelledBg;
  const color =
    s === "active"
      ? Colors.paidText
      : s === "draft"
        ? Colors.placeholder
        : Colors.cancelledText;

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color }]}>
        {s.charAt(0).toUpperCase() + s.slice(1)}
      </Text>
    </View>
  );
}

type Props = {
  collectionId: string;
  items: CollectionProductRow[];
  productsTotal?: number;
};

export function CollectionProductsList({
  collectionId,
  items,
  productsTotal,
}: Props) {
  const [localItems, setLocalItems] = useState<CollectionProductRow[]>(() =>
    normalizePositions(items),
  );
  const [showAll, setShowAll] = useState(false);

  const {
    mutateAsync: reorderAsync,
    isPending,
    canReorder,
  } = useReorderCollectionProducts();

  const lastSavedSig = useRef<string>(items.map((x) => x.id).join("|"));
  const lastGood = useRef<CollectionProductRow[]>(localItems);

  const visibleItems = showAll ? localItems : localItems.slice(0, INITIAL_SHOW);
  const hiddenCount = localItems.length - INITIAL_SHOW;

  const saveOrder = useCallback(
    async (newItems: CollectionProductRow[]) => {
      if (!canReorder) return;
      const sig = newItems.map((x) => x.id).join("|");
      if (sig === lastSavedSig.current) return;

      lastGood.current = newItems;

      try {
        await reorderAsync({
          categoryId: collectionId,
          items: newItems.map((p, idx) => ({
            productId: p.id,
            position: idx + 1,
            ...(p.pinned != null ? { pinned: !!p.pinned } : {}),
          })),
        });
        lastSavedSig.current = sig;
      } catch {
        setLocalItems(normalizePositions(lastGood.current));
      }
    },
    [canReorder, reorderAsync, collectionId],
  );

  const renderItem = useCallback(
    ({ item, drag, isActive }: RenderItemParams<CollectionProductRow>) => (
      <ScaleDecorator>
        <View
          style={[styles.productRow, isActive && styles.productRowDragging]}
        >
          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.productImagePlaceholder}>
              <Ionicons name="cube-outline" size={16} color={Colors.subtle} />
            </View>
          )}

          <View style={styles.productInfo}>
            <Text style={styles.productName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.productPosition}>
              #{item.position}
              {item.pinned ? " · Pinned" : ""}
            </Text>
          </View>

          <StatusBadge status={item.status} />

          {canReorder && (
            <View style={styles.dragHandle} onTouchStart={drag}>
              <Ionicons
                name="reorder-three-outline"
                size={20}
                color={Colors.placeholder}
              />
            </View>
          )}
        </View>
      </ScaleDecorator>
    ),
    [canReorder],
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Products{productsTotal !== undefined ? ` (${productsTotal})` : ""}
        </Text>
        <Text style={styles.headerHint}>
          {!canReorder
            ? ""
            : isPending
              ? "Saving..."
              : "Hold & drag to reorder"}
        </Text>
      </View>

      {localItems.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="cube-outline" size={32} color={Colors.border} />
          <Text style={styles.emptyText}>No products in this collection</Text>
        </View>
      ) : (
        <>
          <DraggableFlatList
            data={visibleItems}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            onDragEnd={({ data }) => {
              // When reordering visible items, merge back with hidden ones
              const hidden = showAll ? [] : localItems.slice(INITIAL_SHOW);
              const merged = normalizePositions([...data, ...hidden]);
              setLocalItems(merged);
              saveOrder(merged);
            }}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            scrollEnabled={false}
          />

          {/* Show more / show less */}
          {localItems.length > INITIAL_SHOW && (
            <Pressable
              style={styles.showMoreBtn}
              onPress={() => setShowAll((v) => !v)}
            >
              <Text style={styles.showMoreText}>
                {showAll
                  ? "Show less"
                  : `Show ${hiddenCount} more product${hiddenCount !== 1 ? "s" : ""}`}
              </Text>
              <Ionicons
                name={showAll ? "chevron-up" : "chevron-down"}
                size={14}
                color={Colors.primary}
              />
            </Pressable>
          )}
        </>
      )}

      {isPending && (
        <View style={styles.savingRow}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.savingText}>Saving order...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.foreground,
  },
  headerHint: {
    fontSize: 11,
    color: Colors.placeholder,
  },
  productRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
    backgroundColor: Colors.card,
  },
  productRowDragging: {
    backgroundColor: Colors.primaryLight,
    opacity: 0.9,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  productImage: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    flexShrink: 0,
  },
  productImagePlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  productInfo: { flex: 1, gap: 3 },
  productName: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  productPosition: { fontSize: 11, color: Colors.subtle },
  dragHandle: {
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  separator: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginLeft: 72,
  },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
  emptyBox: {
    padding: 32,
    alignItems: "center",
    gap: 8,
  },
  emptyText: { fontSize: 13, color: Colors.placeholder },
  showMoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  showMoreText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primary,
  },
  savingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  savingText: { fontSize: 12, color: Colors.placeholder },
});
