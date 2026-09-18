import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";

import { Colors } from "@/shared/constants/colors";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import {
  DateRangeSelector,
  type DatePreset,
} from "@/shared/ui/date-range-selector";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

import { useExportReport, useReportData } from "../hooks/use-reports";
import type { ReportColumn, ReportRow } from "../types/report-data.type";
import type { ReportDefinition } from "../types/report.type";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

/**
 * A table stops being readable past about three columns on a phone.
 *
 * Rather than picking which reports the app supports, the renderer picks
 * a layout: narrow reports keep the grid a merchant expects, wide ones
 * become a card per row. Every report in the registry works, and one
 * added later needs no mobile change.
 */
const TABLE_MAX_COLUMNS = 3;

const iso = (d: Date) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);

function rangeFor(preset: DatePreset) {
  const to = new Date();
  const from = new Date();
  if (preset === "7d") from.setDate(to.getDate() - 6);
  else if (preset === "30d") from.setDate(to.getDate() - 29);
  else if (preset === "90d") from.setDate(to.getDate() - 89);
  else from.setFullYear(to.getFullYear() - 1);
  return { from: iso(from), to: iso(to) };
}

export function ReportDetailScreen({ report }: { report: ReportDefinition }) {
  const { money } = useFormatMoney();
  const [preset, setPreset] = useState<DatePreset>("30d");
  const [exportOpen, setExportOpen] = useState(false);

  // A snapshot describes the present moment, so a date range is
  // meaningless for it and the picker is not shown.
  const isSnapshot = report.kind === "snapshot";
  const range = useMemo(() => rangeFor(preset), [preset]);

  const { data, isLoading, error } = useReportData(
    report.key,
    isSnapshot ? {} : range,
  );
  const exportReport = useExportReport(report.key);

  const columns = data?.columns ?? [];
  const rows = data?.rows ?? [];
  const asTable = columns.length > 0 && columns.length <= TABLE_MAX_COLUMNS;

  const format = (col: ReportColumn, row: ReportRow) => {
    const v = row[col.field];
    if (v === null || v === undefined || v === "") return "—";
    return col.money ? money(v) : String(v);
  };

  const handleExport = async (fmt: "csv" | "excel") => {
    setExportOpen(false);
    try {
      const url = await exportReport.mutateAsync({
        format: fmt,
        ...(isSnapshot ? {} : range),
      });

      // Downloaded first, then handed to the share sheet: sharing a
      // remote URL offers a link, where a merchant wants the file itself
      // — to mail it to their accountant, or open it in Sheets.
      const name = `${report.key}-${range.to}.${fmt === "csv" ? "csv" : "xlsx"}`;
      const target = `${FileSystem.cacheDirectory}${name}`;
      const { uri } = await FileSystem.downloadAsync(url, target);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      } else {
        Alert.alert("Downloaded", "The file was saved to this device.");
      }
    } catch (err) {
      Alert.alert(
        "Export failed",
        getApiErrorMessage(err) ?? "Could not build that file.",
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader
        title={report.title}
        right={
          <Pressable
            onPress={() => setExportOpen(true)}
            hitSlop={8}
            disabled={exportReport.isPending || !rows.length}
            accessibilityLabel="Export this report"
          >
            {exportReport.isPending ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Feather
                name="share"
                size={20}
                color={rows.length ? Colors.primary : Colors.placeholder}
              />
            )}
          </Pressable>
        }
      />

      <KeyboardAwareScrollView contentContainerStyle={styles.content}>
        <Text style={styles.description}>{report.description}</Text>
        {report.basis ? (
          <Text style={styles.basis}>Measured on {report.basis}</Text>
        ) : null}

        {!isSnapshot ? (
          <View style={styles.filterRow}>
            <DateRangeSelector
              preset={preset}
              onPresetChange={setPreset}
              hideCompareMode
            />
          </View>
        ) : null}

        {/* A report can be populated and still incomplete — the merchant
            reading the total needs to know what it leaves out. */}
        {data?.note ? (
          <View style={styles.note}>
            <Feather name="info" size={14} color={Colors.foregroundMuted} />
            <Text style={styles.noteText}>{data.note}</Text>
          </View>
        ) : null}

        {isLoading ? (
          <SkeletonList
            count={5}
            RowComponent={() => <SkeletonListRow lines={2} />}
          />
        ) : error ? (
          <Text style={styles.empty}>
            {getApiErrorMessage(error) ?? "Could not load that report."}
          </Text>
        ) : rows.length === 0 ? (
          <Text style={styles.empty}>
            {data?.emptyMessage ?? "Nothing to show for this period."}
          </Text>
        ) : asTable ? (
          <TableView
            columns={columns}
            rows={rows}
            totals={data?.totals ?? null}
            format={format}
          />
        ) : (
          <CardsView columns={columns} rows={rows} format={format} />
        )}

        {/* Said once, at the foot, for the reports a phone genuinely
            cannot hold — rather than a warning on every wide one. */}
        {!asTable && columns.length >= 7 ? (
          <Text style={styles.wideNote}>
            This one has {columns.length} columns — it reads better on the
            web dashboard.
          </Text>
        ) : null}

        <View style={{ height: 40 }} />
      </KeyboardAwareScrollView>

      <SheetModal visible={exportOpen} onClose={() => setExportOpen(false)}>
        <Text style={styles.sheetTitle}>Export</Text>
        <Pressable style={styles.sourceRow} onPress={() => handleExport("csv")}>
          <Feather name="file-text" size={18} color={Colors.foreground} />
          <Text style={styles.sourceText}>CSV</Text>
        </Pressable>
        <Pressable
          style={styles.sourceRow}
          onPress={() => handleExport("excel")}
        >
          <Feather name="grid" size={18} color={Colors.foreground} />
          <Text style={styles.sourceText}>Excel</Text>
        </Pressable>
      </SheetModal>
    </SafeAreaView>
  );
}

/** Narrow reports keep the grid — P&L, Expenses by Category, Tax Summary. */
function TableView({
  columns,
  rows,
  totals,
  format,
}: {
  columns: ReportColumn[];
  rows: ReportRow[];
  totals: ReportRow | null;
  format: (c: ReportColumn, r: ReportRow) => string;
}) {
  const cell = (c: ReportColumn) => [
    styles.cell,
    c.align === "right" && styles.cellRight,
    // The first column carries the label; the rest are figures, so it
    // takes the room and they size to their contents.
    columns[0] === c ? styles.cellLead : null,
  ];

  return (
    <View style={styles.table}>
      <View style={styles.tableHead}>
        {columns.map((c) => (
          <Text key={c.field} style={[...cell(c), styles.headText]}>
            {c.title}
          </Text>
        ))}
      </View>

      {rows.map((r, i) => (
        <View key={i} style={styles.tableRow}>
          {columns.map((c) => (
            <Text
              key={c.field}
              style={[
                ...cell(c),
                // A statement marks its subtotal lines; blank rows are
                // section breaks and stay empty.
                r.emphasis != null && styles.cellEmphasis,
              ]}
            >
              {format(c, r)}
            </Text>
          ))}
        </View>
      ))}

      {totals ? (
        <View style={[styles.tableRow, styles.totalsRow]}>
          {columns.map((c) => (
            <Text key={c.field} style={[...cell(c), styles.cellEmphasis]}>
              {format(c, totals)}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Wide reports become a card per row.
 *
 * The first column is the title, the first money column is the figure
 * beside it, and everything else reads as label/value lines. Tall, but
 * legible — which a nine-column grid on a phone is not.
 */
function CardsView({
  columns,
  rows,
  format,
}: {
  columns: ReportColumn[];
  rows: ReportRow[];
  format: (c: ReportColumn, r: ReportRow) => string;
}) {
  const [lead, ...rest] = columns;
  const figure = rest.find((c) => c.money);
  const details = rest.filter((c) => c !== figure);

  return (
    <View style={styles.cards}>
      {rows.map((r, i) => (
        <View key={i} style={styles.card}>
          <View style={styles.cardTop}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {format(lead, r)}
            </Text>
            {figure ? (
              <Text style={styles.cardFigure}>{format(figure, r)}</Text>
            ) : null}
          </View>

          {details.map((c) => (
            <View key={c.field} style={styles.cardLine}>
              <Text style={styles.cardLabel}>{c.title}</Text>
              <Text style={styles.cardValue}>{format(c, r)}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 12 },

  description: { fontSize: 14, color: Colors.foreground },
  basis: { fontSize: 12, color: Colors.placeholder, marginTop: -6 },
  filterRow: { flexDirection: "row" },

  note: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: Colors.muted,
  },
  noteText: { flex: 1, fontSize: 12, color: Colors.foregroundMuted },

  empty: {
    textAlign: "center",
    paddingVertical: 40,
    fontSize: 13,
    color: Colors.foregroundMuted,
  },
  wideNote: {
    fontSize: 12,
    color: Colors.placeholder,
    textAlign: "center",
    paddingTop: 8,
  },

  table: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: Colors.card,
  },
  tableHead: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: Colors.muted,
  },
  tableRow: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  totalsRow: { backgroundColor: Colors.muted },
  cell: { fontSize: 13, color: Colors.foreground },
  cellLead: { flex: 1 },
  cellRight: { textAlign: "right", minWidth: 90 },
  cellEmphasis: { fontWeight: "700" },
  headText: { fontSize: 11, fontWeight: "700", color: Colors.foregroundMuted },

  cards: { gap: 10 },
  card: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 14,
    backgroundColor: Colors.card,
    gap: 6,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  cardTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: Colors.foreground,
  },
  cardFigure: { fontSize: 14, fontWeight: "700", color: Colors.foreground },
  cardLine: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  cardLabel: { fontSize: 12, color: Colors.placeholder },
  cardValue: { fontSize: 12, color: Colors.foreground },

  sheetTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.foreground,
    marginBottom: 12,
  },
  sourceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  sourceText: { fontSize: 15, color: Colors.foreground },
});
