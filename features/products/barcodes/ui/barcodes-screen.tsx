// features/products/barcodes/ui/barcodes-screen.tsx
import { useState } from "react";
import { View, Text, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { Button } from "@/shared/ui/button";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import {
  useBulkGenerateForStore,
  useGenerateLabelsPdf,
} from "../hooks/use-barcode-generation";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import type {
  BarcodeFormat,
  BulkGenerateBarcodesResult,
} from "../types/barcode-generation.type";

const FORMAT_OPTIONS: { value: BarcodeFormat; label: string }[] = [
  { value: "code128", label: "Code128" },
  { value: "ean13", label: "EAN-13" },
  { value: "qrcode", label: "QR Code" },
];

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ResultsPanel({
  result,
  onPrint,
  printing,
}: {
  result: BulkGenerateBarcodesResult;
  onPrint: () => void;
  printing: boolean;
}) {
  const errorCap = 5;
  const shownErrors = result.errors.slice(0, errorCap);
  const extraErrors = result.errors.length - shownErrors.length;

  return (
    <View style={styles.resultsPanel}>
      <Text style={styles.resultsTitle}>Results</Text>

      <View style={styles.statsRow}>
        <StatCard label="Total" value={result.total} />
        <StatCard label="Generated" value={result.succeeded} />
        <StatCard label="Skipped" value={result.skipped} />
        <StatCard label="Failed" value={result.failed} />
      </View>

      {result.errors.length > 0 && (
        <View style={styles.errorsBox}>
          {shownErrors.map((err) => (
            <Text
              key={err.variantId}
              style={styles.errorLine}
              numberOfLines={1}
            >
              {err.variantId.slice(0, 8)}… — {err.error}
            </Text>
          ))}
          {extraErrors > 0 && (
            <Text style={styles.errorMore}>+{extraErrors} more</Text>
          )}
        </View>
      )}

      <Button
        variant="primary"
        onPress={onPrint}
        loading={printing}
        disabled={result.results.length === 0}
        style={styles.printBtn}
      >
        {`Print Labels (${result.results.length})`}
      </Button>
    </View>
  );
}

function BarcodesScreenContent() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const [format, setFormat] = useState<BarcodeFormat>("code128");
  const [lastResult, setLastResult] =
    useState<BulkGenerateBarcodesResult | null>(null);

  const generateMutation = useBulkGenerateForStore();
  const printMutation = useGenerateLabelsPdf();

  const runGenerate = (skipExisting: boolean) => {
    if (!activeStoreId) return;
    generateMutation.mutate(
      { storeId: activeStoreId, format, skipExisting },
      {
        onSuccess: (data) => setLastResult(data),
        onError: () =>
          Alert.alert(
            "Error",
            "Could not generate barcodes. Please try again.",
          ),
      },
    );
  };

  const handleGenerateMissing = () => runGenerate(true);

  const handleRegenerateAll = () => {
    Alert.alert(
      "Regenerate All Barcodes",
      "This will overwrite all existing barcodes — previously printed labels will no longer scan correctly.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Regenerate All",
          style: "destructive",
          onPress: () => runGenerate(false),
        },
      ],
    );
  };

  const handlePrint = () => {
    if (!lastResult || lastResult.results.length === 0) return;
    const variantIds = lastResult.results.map((r) => r.variantId);
    printMutation.mutate(
      { variantIds, format },
      {
        onSuccess: async (data) => {
          try {
            await WebBrowser.openBrowserAsync(data.pdfUrl);
          } catch {
            Alert.alert("Error", "Could not open the labels PDF.");
          }
        },
        onError: () =>
          Alert.alert(
            "Error",
            "Could not generate labels PDF. Please try again.",
          ),
      },
    );
  };

  const isGenerating = generateMutation.isPending;
  const generatingMissing =
    isGenerating && generateMutation.variables?.skipExisting === true;
  const generatingAll =
    isGenerating && generateMutation.variables?.skipExisting === false;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader title="Barcodes" />
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, contentWidth]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.explainer}>
          Generate barcodes for your product variants and print labels.
        </Text>

        <Text style={styles.sectionLabel}>Format</Text>
        <SegmentedTabs
          tabs={FORMAT_OPTIONS}
          value={format}
          onChange={setFormat}
        />

        <View style={styles.actions}>
          <Button
            variant="primary"
            onPress={handleGenerateMissing}
            loading={generatingMissing}
            disabled={isGenerating}
          >
            Generate Missing Barcodes
          </Button>

          <Button
            variant="outline"
            onPress={handleRegenerateAll}
            loading={generatingAll}
            disabled={isGenerating}
            style={styles.regenerateBtn}
          >
            Regenerate All
          </Button>
        </View>

        {lastResult && (
          <ResultsPanel
            result={lastResult}
            onPrint={handlePrint}
            printing={printMutation.isPending}
          />
        )}
      </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
}

export function BarcodesScreen() {
  return (
    <PlanScreenGate feature="barcodes" featureName="Barcodes">
      <BarcodesScreenContent />
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, paddingBottom: 40, gap: 16 },

  explainer: {
    fontSize: 14,
    color: Colors.foreground,
    fontWeight: "500",
    lineHeight: 19,
  },

  sectionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },

  actions: {
    gap: 10,
    marginTop: 4,
  },
  regenerateBtn: {
    borderColor: Colors.error,
  },

  resultsPanel: {
    marginTop: 8,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: 16,
    gap: 14,
  },
  resultsTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
  },

  statsRow: {
    flexDirection: "row",
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.muted,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    paddingVertical: 12,
    alignItems: "center",
    gap: 3,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.foreground,
  },
  statLabel: {
    fontSize: 10,
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },

  errorsBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
    gap: 4,
  },
  errorLine: {
    fontSize: 12,
    color: Colors.error,
  },
  errorMore: {
    fontSize: 11,
    color: Colors.error,
    fontWeight: "600",
    marginTop: 2,
  },

  printBtn: { marginTop: 2 },
});
