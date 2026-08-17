import { View, Text, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useListDispatches } from "@/features/inventory/dispatches/hooks/use-dispatches";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import {
  buildSections,
  filterSections,
  type MoreSection,
} from "@/features/more/data/more-sections";
import { MoreSectionCard } from "@/features/more/ui/more-section-card";

/**
 * Sections with a top-level `route` and no items (currently only
 * Analytics) are a single destination rendered as a category row
 * elsewhere in the app's history — flattened here into a one-item
 * section so MoreSectionCard can render it the same as every other
 * category, keeping this screen to one component type. `isSingleItem`
 * tells the render loop to skip the section-title header for these:
 * a heading repeating the one row's own label underneath it is noise.
 */
function normalizeSection(
  section: MoreSection,
): MoreSection & { isSingleItem?: boolean } {
  if (section.route && !section.groups && section.items.length === 0) {
    return {
      ...section,
      route: undefined,
      isSingleItem: true,
      items: [
        {
          label: section.title,
          icon: section.icon,
          route: section.route,
          permissions: section.permissions,
          locked: section.locked,
        },
      ],
    };
  }
  return section;
}

export default function MoreScreen() {
  const tabBarHeight = useTabBarHeight();
  const contentWidth = useContentWidth();
  const { permissions } = useAuthPermissions();
  const { data: pendingDispatches = [] } = useListDispatches("pending");

  const sections = filterSections(
    buildSections(pendingDispatches.length),
    permissions,
  ).map(normalizeSection);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>More</Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: tabBarHeight },
            contentWidth,
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.sectionStack}>
            {sections.map((section) => (
              <MoreSectionCard
                key={section.slug}
                section={section}
                // Finance is the first card under "More" — a "Finance"
                // header right beneath the screen title reads as noise
                // rather than useful wayfinding, so it's dropped here.
                showTitle={!section.isSingleItem && section.slug !== "finance"}
              />
            ))}
          </View>

          <View style={{ height: 20 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  headerTitle: { fontSize: 22, fontWeight: "600", color: Colors.foreground },
  scroll: { flex: 1 },
  content: { paddingTop: 4 },
  sectionStack: { gap: 24 },
});
