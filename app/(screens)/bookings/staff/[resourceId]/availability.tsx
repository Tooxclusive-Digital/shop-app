import {
  View,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { useResource } from "@/features/booking/resources/hooks/use-resources";
import { WeeklyHoursEditor } from "@/features/booking/resources/ui/weekly-hours-editor";
import { DateOverridesList } from "@/features/booking/resources/ui/date-overrides-list";
import { Colors } from "@/shared/constants/colors";

function AvailabilityContent({ resourceId }: { resourceId: string }) {
  const { data: resource } = useResource(resourceId);
  const contentWidth = useContentWidth();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader title={resource?.name ?? "Availability"} />
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              <WeeklyHoursEditor resourceId={resourceId} />
              <DateOverridesList resourceId={resourceId} />
            </ScrollView>
          </KeyboardAvoidingView>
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
});
