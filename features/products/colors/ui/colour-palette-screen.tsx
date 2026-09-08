import { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { EmptyState } from "@/shared/ui/empty-state";
import { HeaderWash } from "@/shared/ui/header-wash";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useProductPermissions } from "@/features/products/hooks/use-product-permissions";

import {
  useBulkCreateColors,
  useColors,
  useCreateColor,
  useDeleteColor,
  useUpdateColor,
} from "../hooks/use-colors";
import { STARTER_PALETTE } from "../data/starter-palette";
import type { ProductColorWithUsage } from "../types/color.type";

const HEX_RE = /^#([0-9a-f]{6})$/i;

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

/**
 * The company's colour palette.
 *
 * Company-scoped, not per store, so "Bordeaux" means one thing across
 * every store. Editing a colour here changes the swatch on every product
 * option using it, which is the point — the alternative is each product
 * carrying its own guess at what the name means.
 *
 * Lives under Manage catalog with collections and bundles: a merchant
 * reaches for it while working on products, not while configuring the
 * business.
 */
export function ColourPaletteScreen() {
  const contentWidth = useContentWidth();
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

  const openCreate = () => {
    setEditing(null);
    setName("");
    setHex("#000000");
    setFormError(null);
    setSheetOpen(true);
  };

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
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.column, contentWidth]}>
        <WashHeader
          title="Colours"
          right={
            canCreate ? (
              <Pressable onPress={openCreate} hitSlop={8} style={styles.addBtn}>
                <Feather name="plus" size={16} color={Colors.primary} />
                <Text style={styles.addBtnText}>Add</Text>
              </Pressable>
            ) : undefined
          }
        />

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
              canCreate
                ? { label: "Add one myself", onPress: openCreate }
                : undefined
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
                    {/* Worth saying before a delete, not after — this is
                        what decides whether removing it matters. */}
                    {c.usageCount > 0
                      ? ` · used ${c.usageCount}×`
                      : " · unused"}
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
      </View>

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
          {/* The swatch is the check: a merchant reads a colour far faster
              than they read six hex digits. */}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  listPad: { paddingHorizontal: 16, paddingTop: 8 },
  sep: { height: 1, backgroundColor: Colors.borderFaint },

  addBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  addBtnText: { fontSize: 14, fontWeight: "600", color: Colors.primary },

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
