import { View, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useListDispatches } from "@/features/inventory/dispatches/hooks/use-dispatches";
import { buildSections, filterSections } from "../data/more-sections";
import { useMySubscription } from "@/features/subscriptions/hooks/use-my-subscription";
import { isEnterprisePlan } from "@/features/subscriptions/config/plan-features.map";
import { MoreSectionCard } from "./more-section-card";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

export function MoreSectionScreen({ slug }: { slug: string }) {
  const contentWidth = useContentWidth();
  const { permissions } = useAuthPermissions();
  const { data: pendingDispatches = [] } = useListDispatches("pending");

  // Same flag the drawer passes: this screen renders section.title in its
  // header, so without it the drawer would say "Storefront" and the
  // screen it opens would say "My Website".
  const { data: subscription } = useMySubscription();
  const isEnterprise = isEnterprisePlan(subscription?.plan?.name);

  const sections = filterSections(
    buildSections(pendingDispatches.length, false, isEnterprise),
    permissions,
  );
  const section = sections.find((s) => s.slug === slug);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.container, contentWidth]}>
        <WashHeader title={section?.title ?? "More"} />

        {section ? (
          <KeyboardAwareScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* Title already sits in the header — don't repeat it above the card. */}
            <MoreSectionCard section={section} showTitle={false} />
            <View style={{ height: 24 }} />
          </KeyboardAwareScrollView>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Section not found.</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingTop: 4 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText: { fontSize: 14, color: Colors.placeholder },
});
