import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState } from "react";
import { router } from "expo-router";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { useCreateProduct } from "../hooks/use-products";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type { ProductStatus } from "../types/product.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

function slugify(v: string) {
  return v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const TYPES = [
  {
    value: "variable" as const,
    label: "Variable",
    desc: "Has options like size & color",
  },
  {
    value: "simple" as const,
    label: "Simple",
    desc: "Single product, no variants",
  },
];

const STATUSES: { value: ProductStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Published" },
];

function CreateProductScreenInner() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const createMutation = useCreateProduct();

  const [name, setName] = useState("");
  const [type, setType] = useState<"simple" | "variable">("variable");
  const [status, setStatus] = useState<ProductStatus>("draft");
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!name.trim()) {
      setError("Product name is required");
      return;
    }
    setError(null);
    try {
      const product = await createMutation.mutateAsync({
        name: name.trim(),
        slug: slugify(name.trim()),
        status,
        productType: type,
        storeId: activeStoreId,
      });
      // Go straight to edit screen
      router.replace(`/(screens)/products/${product.id}/edit` as any);
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ?? "Could not create product — please try again.",
      );
    }
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={styles.flex}
    >
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="New Product"
          right={
            <Pressable
              style={({ pressed }) => [
                styles.createBtn,
                pressed && { opacity: 0.8 },
              ]}
              onPress={handleCreate}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.createBtnText}>Create</Text>
              )}
            </Pressable>
          }
        />


        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hint}>
            <Text style={styles.hintText}>
              Enter a name and choose a type. You can add images, pricing, and
              variants on the next screen.
            </Text>
          </View>

          <Text style={styles.label}>Product Name<RequiredMark /></Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={(v) => {
              setName(v);
              setError(null);
            }}
            placeholder="e.g. Classic Cotton T-Shirt"
            placeholderTextColor={Colors.placeholder}
            autoCapitalize="words"
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleCreate}
          />

          <Text style={styles.label}>Product Type</Text>
          <View style={styles.typeGrid}>
            {TYPES.map((t) => (
              <Pressable
                key={t.value}
                style={[
                  styles.typeCard,
                  type === t.value && styles.typeCardActive,
                ]}
                onPress={() => setType(t.value)}
              >
                <Text
                  style={[
                    styles.typeLabel,
                    type === t.value && styles.typeLabelActive,
                  ]}
                >
                  {t.label}
                </Text>
                <Text style={styles.typeDesc}>{t.desc}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Status</Text>
          <View style={styles.statusRow}>
            {STATUSES.map((s) => (
              <Pressable
                key={s.value}
                style={[
                  styles.statusBtn,
                  status === s.value && styles.statusBtnActive,
                ]}
                onPress={() => setStatus(s.value)}
              >
                <Text
                  style={[
                    styles.statusBtnText,
                    status === s.value && styles.statusBtnTextActive,
                  ]}
                >
                  {s.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={{ height: 40 }} />
        </KeyboardAwareScrollView>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16 },
  createBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.primary,
    borderRadius: 10,
  },
  createBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  hint: {
    backgroundColor: Colors.muted,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  hintText: { fontSize: 13, color: Colors.placeholder, lineHeight: 19 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.3,
    marginBottom: 8,
    marginTop: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
    fontSize: 16,
    color: Colors.foreground,
    backgroundColor: Colors.card,
  },
  typeGrid: { flexDirection: "row", gap: 10 },
  typeCard: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    gap: 4,
  },
  typeCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  typeLabel: { fontSize: 14, fontWeight: "600", color: Colors.placeholder },
  typeLabelActive: { color: Colors.primary },
  typeDesc: { fontSize: 12, color: Colors.placeholder, lineHeight: 16 },
  statusRow: { flexDirection: "row", gap: 10 },
  statusBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  statusBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  statusBtnText: { fontSize: 13, fontWeight: "600", color: Colors.placeholder },
  statusBtnTextActive: { color: Colors.primary },
  errorBox: {
    marginTop: 16,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
});

export function CreateProductScreen() {
  return (
    <PermissionScreenGate anyOf={["products.create"]} name="Add Product">
      <CreateProductScreenInner />
    </PermissionScreenGate>
  );
}
