import { useState } from "react";
import { View, Text, Pressable, TextInput, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type Props = {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
  /**
   * Opt into an inline search field. When set, a magnifier appears beside
   * `right` and expands over the title row on tap — so the screen doesn't
   * need a separate search band underneath.
   */
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
  };
};

// Header for screens rendered over a HeaderWash: rounded white back
// button with a black chevron (not a bordered/filled ScreenHeader,
// which is opaque and would block the wash behind it).
export function WashHeader({ title, onBack, right, search }: Props) {
  const [searchOpen, setSearchOpen] = useState(false);

  if (search && searchOpen) {
    return (
      <View style={styles.header}>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color={Colors.placeholder} />
          <TextInput
            style={styles.searchInput}
            placeholder={search.placeholder ?? "Search…"}
            placeholderTextColor={Colors.placeholder}
            value={search.value}
            onChangeText={search.onChange}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
          />
          <Pressable
            onPress={() => {
              search.onChange("");
              setSearchOpen(false);
            }}
            hitSlop={8}
          >
            <Feather name="x" size={18} color={Colors.placeholder} />
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.header}>
      <Pressable
        style={styles.backBtn}
        onPress={onBack ?? (() => router.back())}
      >
        <Feather name="arrow-left" size={22} color={Colors.foreground} />
      </Pressable>
      {/* Absolutely positioned so the title centres on the screen rather
          than in the gap between the back button and the right-hand
          actions — a header with three icons on the right and one on the
          left would otherwise push it visibly off-centre, and it would
          then disagree with anything centred below it.
          pointerEvents none so it never eats taps meant for the buttons
          it overlaps. */}
      <View style={styles.titleWrap} pointerEvents="none">
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      <View style={styles.rightGroup}>
        {search && (
          <Pressable
            style={styles.roundBtn}
            onPress={() => setSearchOpen(true)}
            hitSlop={8}
          >
            <Feather name="search" size={18} color={Colors.foreground} />
          </Pressable>
        )}
        {right ?? (!search ? <View style={styles.spacer} /> : null)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
  },
  // No white circle any more: it existed to sit on a tinted HeaderWash,
  // and with the wash white it was invisible — leaving only a chevron
  // floating ~19px right of the content below. Negative margin pulls the
  // glyph back to the 16px gutter while keeping a 38px touch target.
  backBtn: {
    width: 38,
    height: 38,
    marginLeft: -10,
    alignItems: "center",
    justifyContent: "center",
  },
  // Right-hand actions keep a neutral box — mirrored inset, no circle.
  roundBtn: {
    width: 38,
    height: 38,
    marginRight: -10,
    alignItems: "center",
    justifyContent: "center",
  },
  rightGroup: { flexDirection: "row", alignItems: "center", gap: 8 },
  titleWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    // Keeps a long title clear of the buttons it would otherwise run
    // under, since it no longer shares the row's flex space.
    paddingHorizontal: 72,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
  },
  spacer: { width: 38, height: 38 },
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
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
});
