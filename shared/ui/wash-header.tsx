import { View, Text, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { BackBar } from "@/shared/ui/back-bar";
import { SearchField } from "@/shared/ui/search-field";

type Props = {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
  /** A search box under the title, always showing. */
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
  };
};

/**
 * A pushed screen's header (redesign, 2026-11-06): back and any actions
 * on a bar, the title large and left-aligned under it, then the search
 * box when the screen has one. Same as the record pages and lists, so
 * every screen opens the same way. (The name is from when it sat over a
 * tinted HeaderWash; both are plain white now.)
 */
export function WashHeader({ title, onBack, right, search }: Props) {
  return (
    <View>
      <BackBar onBack={onBack} right={right} />
      {title ? (
        <Text style={styles.title} accessibilityRole="header" numberOfLines={2}>
          {title}
        </Text>
      ) : null}
      {search ? (
        <SearchField
          value={search.value}
          onChangeText={search.onChange}
          placeholder={search.placeholder ?? "Search"}
          style={styles.search}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    fontSize: 22,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: Colors.foreground,
  },
  search: { marginHorizontal: 16, marginBottom: 8 },
});
