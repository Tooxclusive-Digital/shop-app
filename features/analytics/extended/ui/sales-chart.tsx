import { Colors } from "@/shared/constants/colors";
import {
  ScrollView,
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  PanResponder,
} from "react-native";
import React, { useState, useMemo } from "react";
import Svg, {
  Path,
  Defs,
  LinearGradient,
  Stop,
  Line,
  Text as SvgText,
} from "react-native-svg";
import { useAuthStore } from "@/shared/store/auth-store";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  useCommerceSalesTimeseries,
  type SalesChartPreset,
} from "../../commerce/hooks/use-commerce-overview";
import { useFormatMoney } from "@/shared/hooks/use-format-money";

// Brand blue for sales, a lighter brand blue for orders — charts in blue
// shades rather than a purple and a teal from outside the palette.
const SALES_COLOR = Colors.primary;
const ORDERS_COLOR = "#7fa6d1";

const PRESETS: { label: string; value: SalesChartPreset }[] = [
  { label: "Today", value: "today" },
  { label: "7D", value: "7d" },
  { label: "30D", value: "30d" },
  { label: "90D", value: "90d" },
  { label: "1Y", value: "12m" },
];

const CHART_HEIGHT = 200;
const PAD_LEFT = 48;
const PAD_RIGHT = 8;
const PAD_TOP = 10;
const PAD_BOTTOM = 28;
const INNER_H = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

function fmtXLabel(iso: string, preset: SalesChartPreset) {
  const d = new Date(iso);
  if (preset === "today" || preset === "12h" || preset === "30m") {
    return d.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  }
  if (preset === "12m") {
    return d.toLocaleDateString(undefined, { month: "short" });
  }
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function buildAreaPath(
  points: { px: number; py: number }[],
  bottom: number,
): string {
  if (!points.length) return "";
  let d = `M ${points[0].px} ${points[0].py}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cpx = (prev.px + curr.px) / 2;
    d += ` C ${cpx} ${prev.py}, ${cpx} ${curr.py}, ${curr.px} ${curr.py}`;
  }
  d += ` L ${points[points.length - 1].px} ${bottom}`;
  d += ` L ${points[0].px} ${bottom} Z`;
  return d;
}

function buildLinePath(points: { px: number; py: number }[]): string {
  if (!points.length) return "";
  let d = `M ${points[0].px} ${points[0].py}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cpx = (prev.px + curr.px) / 2;
    d += ` C ${cpx} ${prev.py}, ${cpx} ${curr.py}, ${curr.px} ${curr.py}`;
  }
  return d;
}

type ActivePoint = {
  x: number;
  y: number;
  sales: number;
  orders: number;
  label: string;
};

export function SalesChart() {
  // Live width — stays correct through rotation and iPad Split View,
  // unlike a module-load Dimensions snapshot.
  const { width: windowWidth } = useWindowDimensions();
  const CHART_WIDTH = windowWidth - 64;
  const INNER_W = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const { session } = useAuthStore();
  const { activeStoreId } = useStoreScope();
  const { compact } = useFormatMoney();
  const [preset, setPreset] = useState<SalesChartPreset>("30d");
  const [activePoint, setActivePoint] = useState<ActivePoint | null>(null);

  const { data = [], isLoading } = useCommerceSalesTimeseries(
    { preset, storeId: activeStoreId },
    session,
  );

  const chartData = data
    .filter((d) => d.salesMinor > 0 || d.orders > 0)
    .slice(-30);

  const { salesPoints, ordersPoints, yTicks, xTicks, maxSales } =
    useMemo(() => {
      if (!chartData.length)
        return {
          salesPoints: [],
          ordersPoints: [],
          yTicks: [],
          xTicks: [],
          maxSales: 0,
        };

      const maxSales = Math.max(...chartData.map((d) => d.salesMinor), 1);
      const maxOrders = Math.max(...chartData.map((d) => d.orders), 1);
      const n = chartData.length;

      const salesPoints = chartData.map((d, i) => ({
        px: PAD_LEFT + (i / Math.max(n - 1, 1)) * INNER_W,
        py: PAD_TOP + (1 - d.salesMinor / maxSales) * INNER_H,
      }));

      const ordersPoints = chartData.map((d, i) => ({
        px: PAD_LEFT + (i / Math.max(n - 1, 1)) * INNER_W,
        py: PAD_TOP + (1 - d.orders / maxOrders) * INNER_H,
      }));

      const yTicks = [0, 0.25, 0.5, 0.75, 1].map((pct) => ({
        y: PAD_TOP + (1 - pct) * INNER_H,
        // salesMinor is real kobo — divide by 100 before compact(), which
        // expects major-unit values.
        label: compact((maxSales * pct) / 100),
      }));

      const tickCount = Math.min(5, n);
      const xTicks = Array.from({ length: tickCount }, (_, i) => {
        const idx = Math.round((i / Math.max(tickCount - 1, 1)) * (n - 1));
        return {
          x: PAD_LEFT + (idx / Math.max(n - 1, 1)) * INNER_W,
          label: fmtXLabel(chartData[idx].t, preset),
        };
      });

      return { salesPoints, ordersPoints, yTicks, xTicks, maxSales };
      // compact() is stable in practice (the store's currency doesn't
      // change mid-session) — omitted to avoid recomputing this on every
      // render, matching this hook's pre-existing dep list.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chartData, preset]);

  const handleTouch = (touchX: number) => {
    if (!chartData.length || !salesPoints.length) return;
    const n = chartData.length;
    const idx = Math.round(((touchX - PAD_LEFT) / INNER_W) * (n - 1));
    const clamped = Math.max(0, Math.min(n - 1, idx));
    const point = chartData[clamped];
    const px = salesPoints[clamped]?.px ?? 0;
    const py = salesPoints[clamped]?.py ?? 0;

    setActivePoint({
      x: px,
      y: py,
      sales: point.salesMinor,
      orders: point.orders,
      label: fmtXLabel(point.t, preset),
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => handleTouch(e.nativeEvent.locationX),
        onPanResponderMove: (e) => handleTouch(e.nativeEvent.locationX),
        onPanResponderRelease: () => setActivePoint(null),
      }),
    [chartData, salesPoints],
  );

  const areaPath = buildAreaPath(salesPoints, PAD_TOP + INNER_H);
  const linePath = buildLinePath(salesPoints);
  const ordersPath = buildLinePath(ordersPoints);
  const bottom = PAD_TOP + INNER_H;

  // Tooltip positioning — keep inside chart bounds
  const tooltipX = activePoint
    ? Math.min(Math.max(activePoint.x + 8, PAD_LEFT), CHART_WIDTH - 116)
    : 0;
  const tooltipY = activePoint ? Math.max(activePoint.y - 44, PAD_TOP) : 0;

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>Sales Growth Overview</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.presets}>
            {PRESETS.map((p) => (
              <Pressable
                key={p.value}
                onPress={() => setPreset(p.value)}
                style={[
                  styles.presetBtn,
                  preset === p.value && styles.presetBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.presetText,
                    preset === p.value && styles.presetTextActive,
                  ]}
                >
                  {p.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Chart */}
      {isLoading ? (
        <View style={[styles.skeleton, { height: CHART_HEIGHT }]} />
      ) : !chartData.length || maxSales === 0 ? (
        <View style={[styles.empty, { height: CHART_HEIGHT }]}>
          <Text style={styles.emptyText}>No sales data for this period.</Text>
        </View>
      ) : (
        <View {...panResponder.panHandlers}>
          <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
            <Defs>
              <LinearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={SALES_COLOR} stopOpacity={0.25} />
                <Stop offset="100%" stopColor={SALES_COLOR} stopOpacity={0} />
              </LinearGradient>
            </Defs>

            {/* Y grid lines + labels */}
            {yTicks.map((tick, i) => (
              <React.Fragment key={i}>
                <Line
                  x1={PAD_LEFT}
                  y1={tick.y}
                  x2={CHART_WIDTH - PAD_RIGHT}
                  y2={tick.y}
                  stroke="#f4f4f8"
                  strokeWidth={1}
                />
                <SvgText
                  x={PAD_LEFT - 4}
                  y={tick.y + 3}
                  fontSize={8}
                  fill="#8888a0"
                  textAnchor="end"
                >
                  {tick.label}
                </SvgText>
              </React.Fragment>
            ))}

            {/* X axis line */}
            <Line
              x1={PAD_LEFT}
              y1={bottom}
              x2={CHART_WIDTH - PAD_RIGHT}
              y2={bottom}
              stroke="#e2e2ef"
              strokeWidth={1}
            />

            {/* X labels */}
            {xTicks.map((tick, i) => (
              <SvgText
                key={i}
                x={tick.x}
                y={CHART_HEIGHT - 6}
                fontSize={8}
                fill="#8888a0"
                textAnchor="middle"
              >
                {tick.label}
              </SvgText>
            ))}

            {/* Area fill */}
            <Path d={areaPath} fill="url(#salesGrad)" />

            {/* Sales line */}
            <Path
              d={linePath}
              fill="none"
              stroke={SALES_COLOR}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Orders dashed line */}
            <Path
              d={ordersPath}
              fill="none"
              stroke={ORDERS_COLOR}
              strokeWidth={1.5}
              strokeDasharray="4 3"
              strokeLinecap="round"
            />

            {/* Active crosshair */}
            {activePoint && (
              <>
                {/* Vertical line */}
                <Line
                  x1={activePoint.x}
                  y1={PAD_TOP}
                  x2={activePoint.x}
                  y2={PAD_TOP + INNER_H}
                  stroke={SALES_COLOR}
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />

                {/* Dot */}
                <Path
                  d={`M ${activePoint.x} ${activePoint.y} m -5 0 a 5 5 0 1 0 10 0 a 5 5 0 1 0 -10 0`}
                  fill="#fff"
                  stroke={SALES_COLOR}
                  strokeWidth={2}
                />

                {/* Tooltip background */}
                <Path
                  d={`M ${tooltipX + 6} ${tooltipY} h 96 a 6 6 0 0 1 6 6 v 24 a 6 6 0 0 1 -6 6 h -96 a 6 6 0 0 1 -6 -6 v -24 a 6 6 0 0 1 6 -6 z`}
                  fill="#1a1a2e"
                />

                {/* Tooltip sales value */}
                <SvgText
                  x={tooltipX + 8}
                  y={tooltipY + 14}
                  fontSize={10}
                  fill="#fff"
                  fontWeight="bold"
                >
                  {compact(activePoint.sales / 100)}
                </SvgText>

                {/* Tooltip orders + date */}
                <SvgText
                  x={tooltipX + 8}
                  y={tooltipY + 28}
                  fontSize={9}
                  fill="#a0a0c0"
                >
                  {activePoint.orders} orders · {activePoint.label}
                </SvgText>
              </>
            )}
          </Svg>
        </View>
      )}

      {/* Legend */}
      <View style={styles.summaryRow}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: SALES_COLOR }]} />
          <Text style={styles.legendText}>Sales</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: ORDERS_COLOR }]} />
          <Text style={styles.legendText}>Orders</Text>
        </View>
        {activePoint && (
          <Text style={styles.activeValue}>
            {compact(activePoint.sales / 100)} · {activePoint.orders} orders
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 12,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    padding: 16,
    gap: 12,
  },
  cardHeader: { gap: 10 },
  cardTitle: { fontSize: 13, fontWeight: "600", color: "#1a1a2e" },
  presets: { flexDirection: "row", gap: 6 },
  presetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#f4f4f8",
    borderWidth: 1,
    borderColor: "#e2e2ef",
  },
  presetBtnActive: { backgroundColor: SALES_COLOR, borderColor: SALES_COLOR },
  presetText: { fontSize: 12, fontWeight: "600", color: "#8888a0" },
  presetTextActive: { color: "#fff" },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, color: "#8888a0", fontWeight: "500" },
  activeValue: {
    fontSize: 12,
    color: SALES_COLOR,
    fontWeight: "600",
    marginLeft: "auto",
  },
  skeleton: { backgroundColor: "#f4f4f8", borderRadius: 12 },
  empty: { alignItems: "center", justifyContent: "center" },
  emptyText: { fontSize: 13, color: "#8888a0" },
});
