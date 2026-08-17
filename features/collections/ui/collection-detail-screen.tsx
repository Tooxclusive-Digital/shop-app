import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  useGetCollection,
  useDeleteCollection,
} from "../hooks/use-collections";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useCollectionPermissions } from "../hooks/use-collection-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { EditCollectionSheet } from "./edit-collection-sheet";
import { CollectionProductsList } from "./collection-products-list";
import { Colors } from "@/shared/constants/colors";
import { CollectionImageUpload } from "./collection-image-upload";
import {
  SkeletonBox,
  SkeletonList,
  SkeletonListRow,
} from "@/shared/ui/skeleton";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  collectionId: string;
};

export function CollectionDetailScreen({ collectionId }: Props) {
  const { permissions } = useAuthPermissions();
  const { canUpdate: canUpdateCollection, canDelete: canDeleteCollection } =
    useCollectionPermissions(permissions);
  const contentWidth = useContentWidth();
  const { data, isLoading } = useGetCollection(collectionId);
  const deleteCollection = useDeleteCollection();
  const [editOpen, setEditOpen] = useState(false);

  const handleDelete = () => {
    Alert.alert(
      "Delete Collection",
      "This will permanently delete the collection and cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            Alert.alert(
              "Are you sure?",
              `"${data?.name}" will be deleted permanently.`,
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Yes, Delete",
                  style: "destructive",
                  onPress: async () => {
                    try {
                      await deleteCollection.mutateAsync(collectionId);
                      router.back();
                    } catch (e: any) {
                      Alert.alert("Error", getApiErrorMessage(e) ?? "Could not delete — please try again.");
                    }
                  },
                },
              ],
            );
          },
        },
      ],
    );
  };
  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Collection" />
        <ScrollView
          contentContainerStyle={[styles.content, contentWidth]}
          showsVerticalScrollIndicator={false}
        >
          {/* Info card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <SkeletonBox height={20} width="55%" />
              <SkeletonBox height={24} width={64} borderRadius={8} />
            </View>
            <SkeletonBox height={13} width="80%" style={{ marginTop: 4 }} />
            <SkeletonBox height={13} width="60%" style={{ marginTop: 4 }} />
            <View style={styles.divider} />
            <View style={styles.metaRow}>
              <SkeletonBox height={13} width={60} />
              <SkeletonBox height={13} width={24} />
            </View>
          </View>

          {/* Image card */}
          <SkeletonBox height={180} borderRadius={16} />

          {/* Products card */}
          <View style={styles.card}>
            <SkeletonBox height={15} width="35%" style={{ marginBottom: 12 }} />
            <SkeletonList
              count={4}
              RowComponent={() => <SkeletonListRow hasAvatar lines={2} />}
            />
          </View>
        </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  if (!data) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        <WashHeader title="Collection" />
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>Collection not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const products = (data as any).products ?? [];
  const productsTotal = (data as any).productsTotal ?? products.length;
  const metaTitle = (data as any).metaTitle;
  const metaDescription = (data as any).metaDescription;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <WashHeader
        title={data.name}
        right={
          <View style={styles.headerActions}>
            {canUpdateCollection && (
              <Pressable
                style={styles.headerBtn}
                onPress={() => setEditOpen(true)}
                hitSlop={8}
              >
                <Feather name="edit-2" size={20} color={Colors.foreground} />
              </Pressable>
            )}
            {canDeleteCollection && (
              <Pressable
                style={styles.headerBtn}
                onPress={handleDelete}
                hitSlop={8}
              >
                <Feather name="trash-2" size={20} color={Colors.error} />
              </Pressable>
            )}
          </View>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Info card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.collectionName}>{data.name}</Text>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: data.isActive ? Colors.paidBg : Colors.muted,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  {
                    color: data.isActive ? Colors.paidText : Colors.placeholder,
                  },
                ]}
              >
                {data.isActive ? "Active" : "Inactive"}
              </Text>
            </View>
          </View>

          {data.description && (
            <Text style={styles.description}>{data.description}</Text>
          )}

          <View style={styles.divider} />

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Products</Text>
            <Text style={styles.metaValue}>{productsTotal}</Text>
          </View>
        </View>

        {/* SEO card — only if set */}
        {(metaTitle || metaDescription) && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>SEO</Text>
            {metaTitle && (
              <>
                <Text style={styles.fieldLabel}>Meta Title</Text>
                <Text style={styles.fieldValue}>{metaTitle}</Text>
              </>
            )}
            {metaDescription && (
              <>
                <View style={styles.divider} />
                <Text style={styles.fieldLabel}>Meta Description</Text>
                <Text style={styles.fieldValue}>{metaDescription}</Text>
              </>
            )}
          </View>
        )}

        <CollectionImageUpload
          collectionId={collectionId}
          imageUrl={data.imageUrl}
        />

        {/* Products */}
        <CollectionProductsList
          collectionId={collectionId}
          items={products}
          productsTotal={productsTotal}
        />

        <View style={{ height: 40 }} />
      </ScrollView>

      {data && (
        <EditCollectionSheet
          open={editOpen}
          onClose={() => setEditOpen(false)}
          collection={data}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 12 },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  headerActions: { flexDirection: "row", gap: 4 },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  heroImage: {
    width: "100%",
    height: 180,
    borderRadius: 16,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  collectionName: {
    flex: 1,
    fontSize: 18,
    fontWeight: "600",
    color: Colors.foreground,
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 12, fontWeight: "600" },
  description: {
    fontSize: 13,
    color: Colors.placeholder,
    lineHeight: 20,
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginVertical: 8,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metaLabel: { fontSize: 13, color: Colors.placeholder },
  metaValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  fieldLabel: {
    fontSize: 12,
    color: Colors.placeholder,
    marginTop: 8,
    marginBottom: 4,
  },
  fieldValue: { fontSize: 14, color: Colors.foreground, lineHeight: 20 },
});
