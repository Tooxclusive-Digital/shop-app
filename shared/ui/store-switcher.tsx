import React, { useMemo, useState } from "react";
import { View, Text, Pressable, FlatList, Image, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "../constants/colors";
import { SheetModal } from "./sheet-modal";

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
  /** The person's locations in the active store, for "Working at". */
  locations?: { id: string; name: string }[];
  locationId?: string | null;
  onLocationChange?: (locationId: string) => void;
};

// Same trigger + bottom-sheet pattern as DropdownButton, rather than a
// hand-rolled absolutely-positioned dropdown card — keeps every picker in
// the app opening the same way.
export function StoreSwitcher({
  stores,
  value,
  onChange,
  placeholder = "Choose a store",
  locations = [],
  locationId = null,
  onLocationChange,
}: StoreSwitcherProps) {
  const [open, setOpen] = useState(false);

  const active = useMemo(
    () => (value ? stores.find((s) => s.id === value) : undefined),
    [stores, value],
  );
  const location = locations.find((l) => l.id === locationId);
  // As admin's switcher (#162): where they're working is picked here, and
  // only when they work at more than one location in the store.
  const pickLocation = locations.length > 1 && !!onLocationChange;

  // Nothing to switch between: just the store's name (and where they're
  // working), as admin's single-store switcher — the header leads with it
  // now that the hamburger is gone.
  if (stores.length <= 1 && !pickLocation) {
    return (
      <View style={styles.single}>
        <Text style={styles.triggerText} numberOfLines={1}>
          {active?.name ?? ""}
        </Text>
        {!!location && (
          <Text style={styles.triggerLocation} numberOfLines={1}>
            {location.name}
          </Text>
        )}
      </View>
    );
  }

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.trigger,
          pressed && styles.triggerPressed,
        ]}
      >
        {active?.imageUrl ? (
          <Image source={{ uri: active.imageUrl }} style={styles.storeImage} />
        ) : (
          <View style={styles.storePlaceholder}>
            <Feather name="shopping-bag" size={14} color={Colors.primary} />
          </View>
        )}

        <View style={styles.triggerTextWrap}>
          <Text style={styles.triggerText} numberOfLines={1}>
            {active?.name ?? placeholder}
          </Text>
          {!!location && (
            <Text style={styles.triggerLocation} numberOfLines={1}>
              {location.name}
            </Text>
          )}
        </View>

        <Feather name="chevron-down" size={14} color={Colors.foregroundMuted} />
      </Pressable>

      <SheetModal visible={open} onClose={() => setOpen(false)}>
        {stores.length > 1 && (
          <Text style={styles.sectionLabel}>Select a store</Text>
        )}

        {stores.length > 1 && (
          <FlatList
            data={stores}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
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
                      <Feather
                        name="shopping-bag"
                        size={18}
                        color={Colors.primary}
                      />
                    </View>
                  )}

                  <Text style={styles.storeName} numberOfLines={1}>
                    {item.name}
                  </Text>

                  {selected && (
                    <Feather name="check" size={18} color={Colors.primary} />
                  )}
                </Pressable>
              );
            }}
          />
        )}

        {pickLocation && (
          <View style={stores.length > 1 && styles.locationSection}>
            <Text style={styles.sectionLabel}>Working at</Text>
            {locations.map((loc) => {
              const selected = loc.id === locationId;
              return (
                <Pressable
                  key={loc.id}
                  style={({ pressed }) => [
                    styles.storeRow,
                    selected && styles.storeRowActive,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => {
                    onLocationChange?.(loc.id);
                    setOpen(false);
                  }}
                >
                  <View style={styles.storePlaceholderLg}>
                    <Feather
                      name="map-pin"
                      size={16}
                      color={Colors.primary}
                    />
                  </View>
                  <Text style={styles.storeName} numberOfLines={1}>
                    {loc.name}
                  </Text>
                  {selected && (
                    <Feather name="check" size={18} color={Colors.primary} />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </SheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "transparent",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 7,
    maxWidth: 180,
  },
  pressed: {
    opacity: 0.75,
  },
  triggerPressed: {
    backgroundColor: Colors.primaryMuted,
  },
  triggerTextWrap: { flexShrink: 1, minWidth: 0 },
  single: { paddingHorizontal: 8, paddingVertical: 7, maxWidth: 220 },
  triggerText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  triggerLocation: { fontSize: 11, color: Colors.foregroundMuted },
  locationSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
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
  sectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  storeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 12,
  },
  storeRowActive: {
    backgroundColor: Colors.primaryLight,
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
