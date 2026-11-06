import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";

import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { EmptyState } from "@/shared/ui/empty-state";
import { HeaderWash } from "@/shared/ui/header-wash";
import { RowCard } from "@/shared/ui/row-card";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { SkeletonCollectionRow, SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { SegmentedTabs, type SegmentedTab } from "@/shared/ui/segmented-tabs";

import { useGetCollections } from "../hooks/use-collections";
import { useCollectionPermissions } from "../hooks/use-collection-permissions";
import { CollectionRow } from "./collection-row";
import type { Collection } from "../types/collection.type";

import { useProductPermissions } from "@/features/products/hooks/use-product-permissions";
import {
  useBulkCreateColors,
  useColors,
  useCreateColor,
  useDeleteColor,
  useUpdateColor,
} from "@/features/products/colors/hooks/use-colors";
import { STARTER_PALETTE } from "@/features/products/colors/data/starter-palette";
import type { ProductColorWithUsage } from "@/features/products/colors/types/color.type";

const HEX_RE = /^#([0-9a-f]{6})$/i;

type SetupTab = "collections" | "colours";

const TABS: SegmentedTab<SetupTab>[] = [
  { label: "Collections", value: "collections" },
  { label: "Colours", value: "colours" },
];

/**
 * One screen for both — mirrors admin's "Collections & Colours" nav row,
 * whose own page is tabs over the same two panels (see admin's
 * catalog-setup-client.tsx). Neither is opened often, and each used to
 * cost its own line in the Products gear menu for a screen that's
 * mostly "set once, forget it exists".
 *
 * Colours keeps company-wide scope, not per store — "Bordeaux" means
 * one thing across every store, and editing it here changes the swatch
 * on every product option using it.
 */
export function CatalogSetupScreen() {
  const contentWidth = useContentWidth();
  const [tab, setTab] = useState<SetupTab>("collections");
  // Owned here, not inside ColoursPanel, so the header's add button (a
  // sibling, not a child of the panel) can open the same "new colour"
  // sheet — the panel and the header both need it, and neither is an
  // ancestor of the other. Bumping the counter is the create signal;
  // ColoursPanel resets its form whenever it changes (see its effect),
  // so both the header button and the panel's own empty-state button
  // go through the exact same reset path rather than two copies of it.
  const [createRequestId, setCreateRequestId] = useState(0);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.column, contentWidth]}>
        <WashHeader
          title="Collections and colours"
          right={
            tab === "collections" ? (
              <CollectionsAddButton />
            ) : (
              <ColoursAddButton
                onPress={() => setCreateRequestId((n) => n + 1)}
              />
            )
          }
        />

        <View style={styles.tabsWrapper}>
          <SegmentedTabs tabs={TABS} value={tab} onChange={setTab} />
        </View>

        {tab === "collections" ? (
          <CollectionsPanel />
        ) : (
          <ColoursPanel createRequestId={createRequestId} />
        )}
      </View>
    </SafeAreaView>
  );
}

// ── Collections ──────────────────────────────────────────────────────

function CollectionsAddButton() {
  const { permissions } = useAuthPermissions();
  const { canCreate } = useCollectionPermissions(permissions);
  if (!canCreate) return null;
  return (
    <Pressable
      style={styles.addBtn}
      onPress={() => router.push("/(screens)/collections/new" as never)}
    >
      <Feather name="plus" size={20} color="#fff" />
    </Pressable>
  );
}

function CollectionsPanel() {
  const { permissions } = useAuthPermissions();
  const { canCreate } = useCollectionPermissions(permissions);
  const [refreshing, setRefreshing] = useState(false);

  const { data: collections = [], isLoading, refetch } = useGetCollections();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: Collection }) => (
      <RowCard>
        <CollectionRow
          collection={item}
          onPress={() =>
            router.push(`/(screens)/collections/${item.id}` as any)
          }
        />
      </RowCard>
    ),
    [],
  );

  if (isLoading) {
    return (
      <View style={styles.listPad}>
        <SkeletonList count={6} RowComponent={SkeletonCollectionRow} />
      </View>
    );
  }

  if (collections.length === 0) {
    return (
      <EmptyState
        icon="grid"
        title="No collections yet"
        description="Create collections to organize your products"
        primaryAction={
          canCreate
            ? {
                label: "Create Collection",
                onPress: () => router.push("/(screens)/collections/new" as never),
              }
            : undefined
        }
      />
    );
  }

  return (
    <FlatList
      data={collections}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={Colors.primary}
        />
      }
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.listContent}
      ListHeaderComponent={
        <View style={styles.countRow}>
          <Text style={styles.countText}>
            {collections.length} collection
            {collections.length !== 1 ? "s" : ""}
          </Text>
        </View>
      }
    />
  );
}

// ── Colours ──────────────────────────────────────────────────────────

/** A named colour, shown at the size it will be picked at. */
function Swatch({ hex, size = 32 }: { hex: string; size?: number }) {
  return (
    <View
      style={[
        styles.swatch,
        { width: size, height: size, borderRadius: size / 4, backgroundColor: hex },
      ]}
    />
  );
}

function ColoursAddButton({ onPress }: { onPress: () => void }) {
  const { permissions } = useAuthPermissions();
  const { canCreate } = useProductPermissions(permissions);
  if (!canCreate) return null;
  return (
    <Pressable onPress={onPress} style={styles.addBtn}>
      <Feather name="plus" size={20} color="#fff" />
    </Pressable>
  );
}

function ColoursPanel({ createRequestId }: { createRequestId: number }) {
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate, canDelete } = useProductPermissions(permissions);

  const { data: colours = [], isLoading } = useColors();
  const create = useCreateColor();
  const update = useUpdateColor();
  const remove = useDeleteColor();
  const bulkCreate = useBulkCreateColors();

  const [editing, setEditing] = useState<ProductColorWithUsage | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [name, setName] = useState("");
  const [hex, setHex] = useState("#000000");
  const [formError, setFormError] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...colours].sort((a, b) => a.position - b.position),
    [colours],
  );

  const openCreate = useCallback(() => {
    setEditing(null);
    setName("");
    setHex("#000000");
    setFormError(null);
    setSheetOpen(true);
  }, []);

  // The header's add button lives outside this component (a sibling of
  // the tab content, not inside it — see CatalogSetupScreen), so it
  // can't call openCreate directly. Bumping createRequestId is its
  // signal; this mirrors it into the same reset path the panel's own
  // empty-state button uses, rather than a second copy of the reset.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    openCreate();
    // Only createRequestId should retrigger this — openCreate is stable
    // (useCallback with no deps that change), and including it would be
    // redundant, not incorrect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createRequestId]);

  const openEdit = (c: ProductColorWithUsage) => {
    setEditing(c);
    setName(c.name);
    setHex(c.hex);
    setFormError(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError("Give the colour a name");
      return;
    }
    if (!HEX_RE.test(hex.trim())) {
      setFormError("Use a six-digit hex, like #C41E3A");
      return;
    }

    setFormError(null);
    try {
      if (editing) {
        await update.mutateAsync({
          colorId: editing.id,
          payload: { name: trimmed, hex: hex.trim() },
        });
      } else {
        await create.mutateAsync({ name: trimmed, hex: hex.trim() });
      }
      setSheetOpen(false);
    } catch (err) {
      setFormError(getApiErrorMessage(err) ?? "Could not save that colour");
    }
  };

  const confirmDelete = (c: ProductColorWithUsage) => {
    Alert.alert(
      `Delete ${c.name}?`,
      c.usageCount
        ? `${c.usageCount} product option${c.usageCount === 1 ? "" : "s"} use this colour. They'll keep working, but the swatch falls back to a guess from the name.`
        : "This colour isn't used by any product yet.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => remove.mutate(c.id),
        },
      ],
    );
  };

  const isSaving = create.isPending || update.isPending;

  return (
    <>
      {isLoading ? (
        <View style={styles.listPad}>
          <SkeletonList
            count={6}
            bare
            RowComponent={() => <SkeletonListRow lines={2} />}
          />
        </View>
      ) : sorted.length === 0 ? (
        <EmptyState
          icon="droplet"
          title="No colours yet"
          description="A shared palette keeps the same colour looking the same on every product."
          primaryAction={
            canCreate
              ? {
                  label: bulkCreate.isPending
                    ? "Adding…"
                    : "Start with our standard colours",
                  onPress: () => bulkCreate.mutate([...STARTER_PALETTE]),
                }
              : undefined
          }
          secondaryAction={
            canCreate ? { label: "Add one myself", onPress: openCreate } : undefined
          }
        />
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.listPad}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          renderItem={({ item: c }) => (
            <Pressable
              style={styles.row}
              onPress={canUpdate ? () => openEdit(c) : undefined}
              disabled={!canUpdate}
            >
              <Swatch hex={c.hex} />
              <View style={styles.rowInfo}>
                <Text style={styles.rowName}>{c.name}</Text>
                <Text style={styles.rowMeta}>
                  {c.hex.toUpperCase()}
                  {c.usageCount > 0 ? ` · used ${c.usageCount}×` : " · unused"}
                </Text>
              </View>
              {canDelete ? (
                <Pressable
                  onPress={() => confirmDelete(c)}
                  hitSlop={10}
                  style={styles.deleteBtn}
                  accessibilityLabel={`Delete ${c.name}`}
                >
                  <Feather name="trash-2" size={16} color={Colors.error} />
                </Pressable>
              ) : null}
            </Pressable>
          )}
          ListFooterComponent={<View style={{ height: 40 }} />}
        />
      )}

      <SheetModal visible={sheetOpen} onClose={() => setSheetOpen(false)}>
        <Text style={styles.sheetTitle}>
          {editing ? "Edit colour" : "New colour"}
        </Text>

        <Text style={styles.label}>Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Bordeaux"
          placeholderTextColor={Colors.placeholder}
          style={styles.input}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Hex</Text>
        <View style={styles.hexRow}>
          <TextInput
            value={hex}
            onChangeText={(t) =>
              setHex(t.startsWith("#") ? t : `#${t.replace(/#/g, "")}`)
            }
            placeholder="#C41E3A"
            placeholderTextColor={Colors.placeholder}
            style={[styles.input, styles.hexInput]}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <Swatch hex={HEX_RE.test(hex.trim()) ? hex.trim() : "#e5e5e5"} size={44} />
        </View>

        {editing && editing.usageCount > 0 ? (
          <Text style={styles.usageNote}>
            Used by {editing.usageCount} product option
            {editing.usageCount === 1 ? "" : "s"} — changing it updates them
            all.
          </Text>
        ) : null}

        {formError ? <Text style={styles.error}>{formError}</Text> : null}

        <View style={styles.sheetActions}>
          <Button
            variant="outline"
            fullWidth={false}
            onPress={() => setSheetOpen(false)}
            disabled={isSaving}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Button>
          <Button fullWidth={false} onPress={handleSave} loading={isSaving}>
            <Text style={styles.saveText}>
              {editing ? "Save changes" : "Add colour"}
            </Text>
          </Button>
        </View>
      </SheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  tabsWrapper: { paddingTop: 10, paddingBottom: 10, paddingHorizontal: 16 },

  listPad: { paddingHorizontal: 16, paddingTop: 8 },
  listContent: { paddingTop: 10, paddingBottom: 40 },
  countRow: { paddingHorizontal: 16, paddingBottom: 6 },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  sep: { height: 1, backgroundColor: Colors.borderFaint },

  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  rowInfo: { flex: 1, minWidth: 0 },
  rowName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowMeta: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  deleteBtn: { padding: 6 },

  swatch: { borderWidth: 1, borderColor: Colors.border },

  sheetTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.foreground,
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    marginBottom: 6,
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: Colors.foreground,
    backgroundColor: Colors.card,
    marginBottom: 14,
  },
  hexRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  hexInput: { flex: 1 },
  usageNote: { fontSize: 12, color: Colors.foregroundMuted, marginBottom: 12 },
  error: { fontSize: 13, color: Colors.error, marginBottom: 12 },
  sheetActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 4,
  },
  cancelText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  saveText: { fontSize: 14, fontWeight: "600", color: "#fff" },
});
