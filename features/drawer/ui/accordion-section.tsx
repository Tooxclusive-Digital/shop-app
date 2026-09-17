import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { MoreItem, MoreSection } from "@/features/more/data/more-sections";

/** Flat, expand-in-place row for a More section — tap the row to reveal its
 * items inline instead of navigating to a drill-down screen. Open state is
 * owned by the parent so opening one section can close any other. */
export function AccordionSection({
  section,
  title,
  open,
  onToggle,
}: {
  section: MoreSection;
  /** Overrides the section's own title for display here only — lets the
   * drawer relabel/merge sections without renaming the shared data that the
   * standalone More screen still uses as-is. */
  title?: string;
  open: boolean;
  onToggle: () => void;
}) {
  // Groups render as their own labeled sub-lists instead of flattening
  // into one — otherwise something like "Delete Account" (its own
  // "Danger Zone" group) loses its visual separation from routine
  // settings the moment it's shown inline here.
  const groups = section.groups ?? [{ title: section.title, items: section.items }];
  const showGroupTitles = groups.length > 1;

  return (
    <View>
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        onPress={onToggle}
      >
        <View style={styles.iconWrap}>
          <Feather name={section.icon as any} size={18} color={Colors.foreground} />
        </View>
        <Text style={styles.label}>{title ?? section.title}</Text>
        <Feather
          name={open ? "chevron-up" : "chevron-down"}
          size={18}
          color={Colors.subtle}
        />
      </Pressable>

      {open && (
        <View style={styles.groupStack}>
          {groups.map((group) => (
            <View key={group.title}>
              {/* An empty title is deliberate — the first group in a
                  multi-group section would otherwise just repeat the
                  section heading directly above it. */}
              {showGroupTitles && !!group.title && (
                <Text style={styles.groupTitle}>{group.title}</Text>
              )}
              <View style={styles.itemList}>
                {group.items.map((item) => (
                  <AccordionItem key={item.label} item={item} />
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function AccordionItem({ item }: { item: MoreItem }) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.item,
        pressed && !item.comingSoon && !item.locked && styles.rowPressed,
      ]}
      onPress={() => {
        if (item.comingSoon || item.locked) return;
        if (item.onPress) {
          item.onPress();
          return;
        }
        if (item.route) router.push(item.route as any);
      }}
    >
      <View style={styles.itemIconWrap}>
        <Feather
          name={item.icon as any}
          size={16}
          color={
            item.destructive
              ? Colors.error
              : item.comingSoon || item.locked
                ? Colors.placeholder
                : Colors.foreground
          }
        />
      </View>

      <Text
        style={[
          styles.itemLabel,
          (item.comingSoon || item.locked) && styles.itemLabelMuted,
          item.destructive && styles.itemLabelDestructive,
        ]}
      >
        {item.label}
      </Text>

      {item.locked && (
        <Feather name="lock" size={13} color={Colors.placeholder} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 13,
  },
  rowPressed: { backgroundColor: Colors.muted },
  iconWrap: { width: 22, alignItems: "center" },
  label: { flex: 1, fontSize: 15, fontWeight: "500", color: Colors.foreground },
  groupStack: { paddingBottom: 4, gap: 4 },
  groupTitle: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingLeft: 10,
    paddingTop: 8,
  },
  itemList: {},
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
    paddingLeft: 10,
  },
  itemIconWrap: { width: 20, alignItems: "center" },
  itemLabel: { flex: 1, fontSize: 14, color: Colors.foreground },
  itemLabelMuted: { color: Colors.placeholder },
  itemLabelDestructive: { color: Colors.error },
});
