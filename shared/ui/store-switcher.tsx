import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  FlatList,
  Image,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../constants/colors";

export type StoreSelectItem = {
  id: string;
  name: string;
  imageUrl?: string | null;
  imageAltText?: string | null;
};

type StoreSwitcherProps = {
  stores: StoreSelectItem[];
  value: string | null;
  onChange: (storeId: string) => void;
  placeholder?: string;
};

export function StoreSwitcher({
  stores,
  value,
  onChange,
  placeholder = "Choose a store",
}: StoreSwitcherProps) {
  const [open, setOpen] = useState(false);

  const active = useMemo(
    () => (value ? stores.find((s) => s.id === value) : undefined),
    [stores, value],
  );

  // Single store — just show the name, no switcher
  if (stores.length <= 1) {
    return (
      <View style={styles.trigger}>
        {active?.imageUrl ? (
          <Image source={{ uri: active.imageUrl }} style={styles.storeImage} />
        ) : (
          <View style={styles.storePlaceholder}>
            <Ionicons
              name="storefront-outline"
              size={14}
              color={Colors.primary}
            />
          </View>
        )}
        <Text style={styles.triggerText} numberOfLines={1}>
          {active?.name ?? placeholder}
        </Text>
      </View>
    );
  }

  return (
    <>
      {/* Trigger */}
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        {active?.imageUrl ? (
          <Image source={{ uri: active.imageUrl }} style={styles.storeImage} />
        ) : (
          <View style={styles.storePlaceholder}>
            <Ionicons
              name="storefront-outline"
              size={14}
              color={Colors.primary}
            />
          </View>
        )}

        <Text style={styles.triggerText} numberOfLines={1}>
          {active?.name ?? placeholder}
        </Text>

        <Ionicons
          name="chevron-expand"
          size={14}
          color={Colors.foregroundMuted}
        />
      </Pressable>

      {/* Dropdown Modal */}
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />

        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Select a store</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={8}>
              <Ionicons name="close" size={20} color={Colors.foregroundMuted} />
            </Pressable>
          </View>

          <FlatList
            data={stores}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => {
              const selected = item.id === value;
              return (
                <Pressable
                  style={({ pressed }) => [
                    styles.storeRow,
                    selected && styles.storeRowActive,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => {
                    onChange(item.id);
                    setOpen(false);
                  }}
                >
                  {item.imageUrl ? (
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={styles.storeImageLg}
                    />
                  ) : (
                    <View style={styles.storePlaceholderLg}>
                      <Ionicons
                        name="storefront-outline"
                        size={18}
                        color={Colors.primary}
                      />
                    </View>
                  )}

                  <Text style={styles.storeName} numberOfLines={1}>
                    {item.name}
                  </Text>

                  {selected && (
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={Colors.primary}
                    />
                  )}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.background,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    maxWidth: 180,
  },
  pressed: {
    opacity: 0.75,
  },
  triggerText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1a1a2e",
    flex: 1,
  },
  storeImage: {
    width: 20,
    height: 20,
    borderRadius: 6,
  },
  storePlaceholder: {
    width: 20,
    height: 20,
    borderRadius: 6,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  sheet: {
    position: "absolute",
    top: 70,
    left: 16,
    right: 16,
    backgroundColor: Colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sheetTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  storeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  storeRowActive: {
    backgroundColor: Colors.background,
  },
  storeImageLg: {
    width: 32,
    height: 32,
    borderRadius: 8,
  },
  storePlaceholderLg: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  storeName: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foreground,
    flex: 1,
  },
});
