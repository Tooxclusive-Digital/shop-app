import { JSX, useEffect, useRef } from "react";
import { Animated, View, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";

// ─────────────────────────────────────────────
// Base animated skeleton box
// ─────────────────────────────────────────────
export function SkeletonBox({
  width,
  height,
  borderRadius = 8,
  style,
}: {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: any;
}) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width: width ?? "100%",
          height,
          borderRadius,
          backgroundColor: Colors.border,
          opacity,
        },
        style,
      ]}
    />
  );
}

// ─────────────────────────────────────────────
// List row skeleton
// Used in: orders, invoices, quotes, customers,
//          payments, reviews, collections
// ─────────────────────────────────────────────
export function SkeletonListRow({
  hasAvatar = false,
  lines = 2,
}: {
  hasAvatar?: boolean;
  lines?: number;
}) {
  return (
    <View style={styles.listRow}>
      {hasAvatar && <SkeletonBox width={44} height={44} borderRadius={22} />}
      <View style={styles.listRowInfo}>
        <SkeletonBox height={14} width="65%" />
        {lines >= 2 && (
          <SkeletonBox height={11} width="45%" style={styles.mt6} />
        )}
        {lines >= 3 && (
          <SkeletonBox height={10} width="30%" style={styles.mt4} />
        )}
      </View>
      <View style={styles.listRowRight}>
        <SkeletonBox height={14} width={64} />
        <SkeletonBox
          height={20}
          width={56}
          borderRadius={6}
          style={styles.mt6}
        />
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// Section header skeleton (Today, Yesterday etc)
// Used in: orders, payments
// ─────────────────────────────────────────────
export function SkeletonSectionHeader() {
  return (
    <View style={styles.sectionHeader}>
      <SkeletonBox height={11} width="25%" borderRadius={4} />
    </View>
  );
}

// ─────────────────────────────────────────────
// Metric card skeleton (horizontal scroll)
// Used in: dashboard analytics
// ─────────────────────────────────────────────
export function SkeletonMetricCard() {
  return (
    <View style={styles.metricCard}>
      <View style={styles.metricCardTop}>
        <SkeletonBox height={10} width="55%" />
        <SkeletonBox width={13} height={13} borderRadius={3} />
      </View>
      <SkeletonBox height={24} width="70%" style={styles.mt8} />
      <SkeletonBox height={10} width="40%" style={styles.mt6} />
      <SkeletonBox height={9} width="35%" style={styles.mt4} />
    </View>
  );
}

// ─────────────────────────────────────────────
// Detail card skeleton
// Used in: order detail, invoice detail,
//          customer detail, collection detail
// ─────────────────────────────────────────────
export function SkeletonDetailCard({ rows = 4 }: { rows?: number }) {
  return (
    <View style={styles.detailCard}>
      <SkeletonBox height={15} width="40%" style={styles.mb12} />
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i}>
          <View style={styles.detailRow}>
            <SkeletonBox height={12} width="30%" />
            <SkeletonBox height={12} width="40%" />
          </View>
          {i < rows - 1 && <View style={styles.divider} />}
        </View>
      ))}
    </View>
  );
}

// ─────────────────────────────────────────────
// Profile card skeleton
// Used in: customer detail, top of detail screens
// ─────────────────────────────────────────────
export function SkeletonProfileCard() {
  return (
    <View style={styles.profileCard}>
      <SkeletonBox width={64} height={64} borderRadius={32} />
      <SkeletonBox height={18} width="45%" style={styles.mt10} />
      <SkeletonBox height={12} width="55%" style={styles.mt6} />
      <SkeletonBox
        height={22}
        width={72}
        borderRadius={20}
        style={styles.mt8}
      />
    </View>
  );
}

// ─────────────────────────────────────────────
// Order row skeleton (with image)
// Used in: orders list
// ─────────────────────────────────────────────
export function SkeletonOrderRow() {
  return (
    <View style={styles.listRow}>
      <SkeletonBox width={48} height={48} borderRadius={10} />
      <View style={styles.listRowInfo}>
        <SkeletonBox height={14} width="60%" />
        <SkeletonBox height={11} width="40%" style={styles.mt6} />
        <View style={styles.orderBottomRow}>
          <SkeletonBox height={10} width={72} />
          <SkeletonBox height={10} width={48} />
        </View>
      </View>
      <View style={styles.listRowRight}>
        <SkeletonBox height={15} width={72} />
        <SkeletonBox
          height={20}
          width={60}
          borderRadius={6}
          style={styles.mt6}
        />
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// Invoice / Quote row skeleton
// ─────────────────────────────────────────────
export function SkeletonInvoiceRow() {
  return (
    <View style={styles.listRow}>
      <View style={styles.listRowInfo}>
        <View style={styles.invoiceTopRow}>
          <SkeletonBox height={14} width="35%" />
          <SkeletonBox height={20} width={56} borderRadius={6} />
        </View>
        <SkeletonBox height={11} width="50%" style={styles.mt6} />
        <SkeletonBox height={11} width="30%" style={styles.mt4} />
      </View>
      <SkeletonBox height={15} width={80} style={styles.ml8} />
    </View>
  );
}

// ─────────────────────────────────────────────
// Inventory group row skeleton
// ─────────────────────────────────────────────
export function SkeletonInventoryRow() {
  return (
    <View style={styles.inventoryRow}>
      <View style={styles.inventoryLeft}>
        <SkeletonBox width={16} height={16} borderRadius={3} />
        <View style={styles.listRowInfo}>
          <SkeletonBox height={14} width="55%" />
          <SkeletonBox height={10} width="30%" style={styles.mt4} />
        </View>
      </View>
      <View style={styles.inventoryRight}>
        <View style={styles.stockCol}>
          <SkeletonBox height={9} width={32} />
          <SkeletonBox height={18} width={32} style={styles.mt4} />
        </View>
        <View style={styles.stockCol}>
          <SkeletonBox height={9} width={40} />
          <SkeletonBox height={18} width={32} style={styles.mt4} />
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// Transfer row skeleton
// ─────────────────────────────────────────────
export function SkeletonTransferRow() {
  return (
    <View style={styles.listRow}>
      <View style={styles.listRowInfo}>
        <View style={styles.invoiceTopRow}>
          <SkeletonBox height={14} width="60%" />
          <SkeletonBox height={20} width={72} borderRadius={6} />
        </View>
        <SkeletonBox height={11} width="40%" style={styles.mt6} />
        <SkeletonBox height={10} width="70%" style={styles.mt4} />
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// Ledger / stock movement row skeleton
// ─────────────────────────────────────────────
export function SkeletonLedgerRow() {
  return (
    <View style={styles.listRow}>
      <View style={styles.listRowInfo}>
        <View style={styles.invoiceTopRow}>
          <SkeletonBox height={13} width="50%" />
          <SkeletonBox height={20} width={72} borderRadius={6} />
        </View>
        <SkeletonBox height={11} width="35%" style={styles.mt6} />
        <SkeletonBox height={10} width="25%" style={styles.mt4} />
      </View>
      <View style={styles.ledgerRight}>
        <View style={styles.stockCol}>
          <SkeletonBox height={9} width={28} />
          <SkeletonBox height={16} width={28} style={styles.mt4} />
        </View>
        <View style={styles.stockCol}>
          <SkeletonBox height={9} width={28} />
          <SkeletonBox height={16} width={28} style={styles.mt4} />
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// Collection row skeleton
// ─────────────────────────────────────────────
export function SkeletonCollectionRow() {
  return (
    <View style={styles.listRow}>
      <SkeletonBox width={48} height={48} borderRadius={10} />
      <View style={styles.listRowInfo}>
        <View style={styles.invoiceTopRow}>
          <SkeletonBox height={14} width="50%" />
          <SkeletonBox height={20} width={52} borderRadius={6} />
        </View>
        <SkeletonBox height={11} width="35%" style={styles.mt6} />
        <SkeletonBox height={10} width="25%" style={styles.mt4} />
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// Review row skeleton
// ─────────────────────────────────────────────
export function SkeletonReviewRow() {
  return (
    <View style={styles.listRow}>
      <View style={styles.listRowInfo}>
        <View style={styles.invoiceTopRow}>
          <SkeletonBox height={14} width="40%" />
          <SkeletonBox height={20} width={60} borderRadius={6} />
        </View>
        <SkeletonBox height={11} width="30%" style={styles.mt6} />
        <SkeletonBox height={11} width="80%" style={styles.mt4} />
        <SkeletonBox height={10} width="55%" style={styles.mt4} />
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// Abandoned cart row skeleton
// ─────────────────────────────────────────────
export function SkeletonAbandonedCartRow() {
  return (
    <View style={styles.listRow}>
      <View style={styles.listRowInfo}>
        <SkeletonBox height={14} width="45%" />
        <SkeletonBox height={11} width="60%" style={styles.mt4} />
        <SkeletonBox height={11} width="35%" style={styles.mt4} />
      </View>
      <View style={{ alignItems: "flex-end", gap: 6 }}>
        <SkeletonBox height={14} width={80} />
        <SkeletonBox height={20} width={56} borderRadius={6} />
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// Full screen list skeleton (wraps N rows)
// ─────────────────────────────────────────────
export function SkeletonList({
  count = 8,
  RowComponent,
  bare = false,
}: {
  count?: number;
  RowComponent: () => JSX.Element;
  /** Render flush rows with dividers instead of floating cards — for lists nested inside another card (e.g. a detail-screen section). */
  bare?: boolean;
}) {
  if (bare) {
    return (
      <View style={styles.skeletonListBare}>
        {Array.from({ length: count }).map((_, i) => (
          <View key={i}>
            <RowComponent />
            {i < count - 1 && <View style={styles.separator} />}
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.skeletonList}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.skeletonCard}>
          <RowComponent />
        </View>
      ))}
    </View>
  );
}

export function SkeletonFileGrid({
  columns = 3,
  rows = 4,
}: {
  columns?: number;
  rows?: number;
}) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <View style={fileGridStyles.grid}>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <View key={rowIndex} style={fileGridStyles.row}>
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Animated.View
              key={colIndex}
              style={[fileGridStyles.cell, { opacity }]}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const fileGridStyles = StyleSheet.create({
  grid: { padding: 4 },
  row: { flexDirection: "row" },
  cell: {
    flex: 1,
    aspectRatio: 1,
    margin: 2,
    borderRadius: 8,
    backgroundColor: Colors.border,
  },
});

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────
const styles = StyleSheet.create({
  // List row
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  listRowInfo: { flex: 1, gap: 0 },
  listRowRight: { alignItems: "flex-end", gap: 0 },

  // Section header
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.background,
  },

  // Metric card
  metricCard: {
    width: 150,
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
  },
  metricCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  // Detail card
  detailCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
  },
  divider: { height: 1, backgroundColor: Colors.borderFaint },

  // Profile card
  profileCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 24,
    alignItems: "center",
  },

  // Order row
  orderBottomRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },

  // Invoice row
  invoiceTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  // Inventory row
  inventoryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  inventoryLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  inventoryRight: { flexDirection: "row", gap: 12 },
  stockCol: { alignItems: "center", minWidth: 44 },

  // Ledger right
  ledgerRight: { flexDirection: "row", gap: 12, alignItems: "center" },

  // List wrapper
  skeletonList: { paddingTop: 4, paddingBottom: 40 },
  skeletonCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    overflow: "hidden",
  },
  skeletonListBare: {},
  separator: { height: 1, backgroundColor: Colors.borderFaint },

  // Spacing helpers
  mt4: { marginTop: 4 },
  mt6: { marginTop: 6 },
  mt8: { marginTop: 8 },
  mt10: { marginTop: 10 },
  mb12: { marginBottom: 12 },
  ml8: { marginLeft: 8 },
});
