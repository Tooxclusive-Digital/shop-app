import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { RowCard, RowCardGroup } from "@/shared/ui/row-card";
import { useContentWidth } from "@/shared/ui/content-container";
import {
  useGlobalSearch,
  type SearchScope,
  type SearchResult,
} from "../hooks/use-global-search";

const SECTION_META = {
  orders: { label: "Orders", href: (id: string) => `/(screens)/orders/${id}` },
  invoices: {
    label: "Invoices",
    href: (id: string) => `/(screens)/invoices/${id}`,
  },
  quotes: { label: "Quotes", href: (id: string) => `/(screens)/quotes/${id}` },
  customers: {
    label: "Customers",
    href: (id: string) => `/(screens)/customers/${id}`,
  },
} as const;

type Section = keyof typeof SECTION_META;
const SECTIONS: Section[] = ["orders", "invoices", "quotes", "customers"];

const SEARCH_SCOPES: { value: SearchScope; label: string }[] = [
  { value: "all", label: "All" },
  { value: "customers", label: "Customers" },
  { value: "orders", label: "Orders" },
  { value: "invoices", label: "Invoices" },
  { value: "quotes", label: "Quotes" },
];

export function SearchScreen() {
  const {
    query,
    setQuery,
    scope,
    setScope,
    results,
    isLoading,
    clear,
    totalResults,
    debouncedQuery,
  } = useGlobalSearch();
  const [focused, setFocused] = useState(true);
  const contentWidth = useContentWidth();

  const showResults = debouncedQuery.trim().length >= 2;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.container, contentWidth]}>
        <View style={styles.header}>
          <Pressable
            style={styles.backBtn}
            onPress={() => router.back()}
            hitSlop={8}
          >
            <Feather name="arrow-left" size={22} color={Colors.foreground} />
          </Pressable>

          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.input}
              placeholder="Search orders, invoices, quotes, customers…"
              placeholderTextColor={Colors.placeholder}
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus={focused}
              onBlur={() => setFocused(false)}
            />
            {query.length > 0 && (
              <Pressable onPress={clear} hitSlop={8}>
                <Feather name="x" size={18} color={Colors.placeholder} />
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.tabsWrapper}>
          <SegmentedTabs
            tabs={SEARCH_SCOPES}
            value={scope}
            onChange={setScope}
            scrollable
          />
        </View>

        <KeyboardAwareScrollView
          style={styles.results}
          contentContainerStyle={styles.resultsContent}
          keyboardShouldPersistTaps="handled"
        >
          {!showResults && !isLoading && (
            <View style={styles.placeholder}>
              <View style={styles.placeholderIconWrap}>
                <Feather name="search" size={28} color={Colors.placeholder} />
              </View>
              <Text style={styles.placeholderText}>
                Search orders, invoices, quotes, and customers
              </Text>
            </View>
          )}

          {isLoading && (
            <View style={styles.loading}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          )}

          {!isLoading && showResults && totalResults === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                {`No results for “${debouncedQuery}”`}
              </Text>
            </View>
          )}

          {!isLoading &&
            showResults &&
            SECTIONS.filter((s) => scope === "all" || scope === s).map(
              (section) => {
                const rows = results[section];
                if (rows.length === 0) return null;
                const meta = SECTION_META[section];

                return (
                  <View key={section} style={styles.section}>
                    <Text style={styles.sectionTitleInset}>{meta.label}</Text>
                    <RowCardGroup>
                      {rows.map((row: SearchResult, index: number) => (
                        <RowCard key={row.id} last={index === rows.length - 1}>
                          <Pressable
                            style={({ pressed }) => [
                              styles.row,
                              pressed && styles.rowPressed,
                            ]}
                            onPress={() =>
                              router.push(meta.href(row.id) as any)
                            }
                          >
                            <View style={styles.rowText}>
                              <Text style={styles.rowNumber} numberOfLines={1}>
                                {row.number ?? row.customer ?? "—"}
                              </Text>
                              {row.customer && row.number && (
                                <Text style={styles.rowSub} numberOfLines={1}>
                                  {row.customer}
                                </Text>
                              )}
                            </View>
                            {row.status && (
                              <Text style={styles.rowStatus}>{row.status}</Text>
                            )}
                          </Pressable>
                        </RowCard>
                      ))}
                    </RowCardGroup>
                  </View>
                );
              },
            )}
        </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  input: { flex: 1, fontSize: 14, color: Colors.foreground },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  tabsWrapper: { paddingHorizontal: 16, paddingBottom: 12 },
  results: { flex: 1 },
  resultsContent: { paddingBottom: 40 },
  loading: { paddingTop: 40, alignItems: "center" },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    paddingHorizontal: 40,
    gap: 14,
  },
  placeholderIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderText: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
  },
  empty: { paddingTop: 40, alignItems: "center" },
  emptyText: { fontSize: 14, color: Colors.placeholder },
  section: { gap: 8, marginBottom: 20 },
  sectionTitleInset: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  rowPressed: { backgroundColor: Colors.muted },
  rowText: { flex: 1 },
  rowNumber: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowSub: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  rowStatus: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "capitalize",
  },
});
