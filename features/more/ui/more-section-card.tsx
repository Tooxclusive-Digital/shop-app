import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { MoreItem, MoreSection } from "../data/more-sections";

/**
 * Renders one section's items as a card. Used by the per-section drill-down
 * screen; the top-level More screen shows category rows instead.
 *
 * Sections with `groups` render as several labelled cards so a longer screen
 * still scans as a few short lists.
 */
export function MoreSectionCard({
  section,
  showTitle = true,
}: {
  section: MoreSection;
  showTitle?: boolean;
}) {
  if (section.groups) {
    return (
      <View style={styles.groupStack}>
        {section.groups.map((group) => (
          <ItemCard key={group.title} title={group.title} items={group.items} />
        ))}
      </View>
    );
  }

  return (
    <ItemCard
      title={showTitle ? section.title : undefined}
      items={section.items}
    />
  );
}

function ItemCard({ title, items }: { title?: string; items: MoreItem[] }) {
  return (
    <View style={styles.section}>
      {title && <Text style={styles.sectionTitle}>{title}</Text>}
      <View style={styles.card}>
        {items.map((item, index) => (
          <View key={item.label}>
            <Pressable
              style={({ pressed }) => [
                styles.item,
                pressed &&
                  !item.comingSoon &&
                  !item.locked &&
                  styles.itemPressed,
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
              <View style={{ width: 22, alignItems: "center" }}>
                <Feather
                  name={item.icon as any}
                  size={19}
                  color={
                    item.destructive
                      ? Colors.error
                      : item.comingSoon || item.locked
                        ? Colors.placeholder
                        : Colors.black30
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

              {item.badge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {item.badge > 99 ? "99+" : item.badge}
                  </Text>
                </View>
              ) : null}

              {item.comingSoon ? (
                <View style={styles.comingSoonBadge}>
                  <Text style={styles.comingSoonText}>Soon</Text>
                </View>
              ) : item.locked ? (
                <Feather name="lock" size={14} color={Colors.placeholder} />
              ) : (
                <Feather
                  name="chevron-right"
                  size={16}
                  color={item.destructive ? Colors.errorLight : Colors.subtle}
                />
              )}
            </Pressable>

            {index < items.length - 1 && <View style={styles.separator} />}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  groupStack: { gap: 24 },
  section: { gap: 8 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "capitalize",
    letterSpacing: 0.5,
    // Aligns with the item labels below rather than sitting flush against
    // the screen edge now that the screen has no inset of its own.
    paddingHorizontal: 16,
  },
  // Full-bleed: the screen has no horizontal inset, so a rounded border
  // hugging both edges would read as a mistake. Top/bottom hairlines only.
  card: {
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.borderFaint,
    overflow: "hidden",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 14,
  },
  itemPressed: { backgroundColor: Colors.muted },
  itemLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foreground,
  },
  itemLabelMuted: { color: Colors.placeholder },
  itemLabelDestructive: { color: Colors.error },
  separator: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    // Aligns with the label: item paddingHorizontal 16 + icon 22 + gap 14.
    marginLeft: 52,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.error,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
    marginRight: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#fff",
  },
  comingSoonBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: Colors.muted,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  comingSoonText: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.placeholder,
  },
});
