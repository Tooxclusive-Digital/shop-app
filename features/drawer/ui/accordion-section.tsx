import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { MoreItemIcon } from "@/features/more/ui/more-item-icon";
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

  // A route-backed section (Products) is a direct link, not an
  // accordion — it has nothing to expand into. section.route existed on
  // the type but was never actually read here, which meant a
  // single-destination section always opened to an empty list instead
  // of navigating. Locked mirrors AccordionItem's own guard, so a
  // plan-gated route-backed section shows its lock rather than silently
  // navigating into a screen that would 403.
  if (section.route) {
    // accent (Plugins today) gets the app's primary colour instead of
    // the neutral row every other section shares, and a tinted tile
    // behind its icon instead of a bare one — enough to make it read
    // as "notice me" rather than one more row in the list.
    const accented = !!section.accent && !section.locked;
    return (
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        onPress={() => {
          if (section.locked) return;
          router.push(section.route as any);
        }}
      >
        <View style={[styles.iconWrap, accented && styles.iconWrapAccent]}>
          <Feather
            name={section.icon as any}
            size={18}
            color={
              section.locked
                ? Colors.placeholder
                : accented
                  ? Colors.primary
                  : Colors.foreground
            }
          />
        </View>
        <Text
          style={[
            styles.label,
            section.locked && styles.itemLabelMuted,
            accented && styles.labelAccent,
          ]}
        >
          {title ?? section.title}
        </Text>
        {/* Plugins' "N off" count — informational, not urgent the way
            Dispatches' pending count is, so it borrows the row's own
            accent colour rather than the red "needs action" badge
            elsewhere in the app. */}
        {!section.locked && !!section.badge && (
          <View style={styles.sectionBadge}>
            <Text style={styles.sectionBadgeText}>
              {section.badge > 99 ? "99+" : section.badge}
            </Text>
          </View>
        )}
        {section.locked && (
          <Feather name="lock" size={13} color={Colors.placeholder} />
        )}
      </Pressable>
    );
  }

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
        <MoreItemIcon
          item={item}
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
  // A tinted tile, not just a recoloured icon — the same "tile behind
  // the icon" language used for stat cards elsewhere in the app, so
  // Plugins reads as a distinct kind of row rather than the neutral
  // ones around it just borrowing a colour.
  iconWrapAccent: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 8,
    paddingVertical: 4,
  },
  label: { flex: 1, fontSize: 15, fontWeight: "500", color: Colors.foreground },
  labelAccent: { color: Colors.primary, fontWeight: "600" },
  sectionBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  sectionBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.primary,
  },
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
