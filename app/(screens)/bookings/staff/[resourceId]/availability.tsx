import { View, Text, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useResourcePermissions } from "@/features/booking/resources/hooks/use-resource-permissions";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { useResource } from "@/features/booking/resources/hooks/use-resources";
import { WeeklyHoursEditor } from "@/features/booking/resources/ui/weekly-hours-editor";
import { DateOverridesList } from "@/features/booking/resources/ui/date-overrides-list";
import { Colors } from "@/shared/constants/colors";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

function AvailabilityContent({ resourceId }: { resourceId: string }) {
  const { data: resource } = useResource(resourceId);
  const contentWidth = useContentWidth();
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useResourcePermissions(permissions);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        <View style={[styles.contentColumn, contentWidth]}>
          {/* Their name, role and services are edited on their own
              page; this one is their hours. */}
          <WashHeader
            title={resource?.name ?? "Availability"}
            right={
              canUpdate ? (
                <Pressable
                  style={styles.edit}
                  onPress={() =>
                    router.push(
                      `/(screens)/bookings/staff/${resourceId}/edit` as any,
                    )
                  }
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Edit staff member"
                >
                  <Text style={styles.editText}>Edit</Text>
                </Pressable>
              ) : undefined
            }
          />
            <KeyboardAwareScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              <WeeklyHoursEditor resourceId={resourceId} />
              <DateOverridesList resourceId={resourceId} />
            </KeyboardAwareScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}

export default function BookingStaffAvailabilityPage() {
  const { resourceId } = useLocalSearchParams<{ resourceId: string }>();

  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate anyOf={["bookings.availability.read"]} name="Availability">
        <View style={styles.pageContainer}>
          <AvailabilityContent resourceId={resourceId} />
        </View>
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  pageContainer: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  edit: { height: 44, justifyContent: "center", paddingHorizontal: 12 },
  editText: { fontSize: 15, fontWeight: "600", color: Colors.primary },
});
