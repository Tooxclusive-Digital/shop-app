import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SectionHeading } from "@/shared/ui/section-heading";
import { useOnboardingChecklist } from "../hooks/use-onboarding-checklist";
import { onboardingTaskLabels } from "../config/onboarding-tasks";
import type { OnboardingTaskKey } from "../types/onboarding.type";

/**
 * Home's setup progress as one row: how far along, and the next thing to
 * do (redesign, 2026-11-06). Was a card listing every unfinished task;
 * the next one is all a merchant acts on, and the rest follow in turn.
 */
export function OnboardingChecklist() {
  const { onboarding, isLoading, totalTasks, completedTasks, allCompleted } =
    useOnboardingChecklist();

  if (isLoading || !onboarding || allCompleted || !totalTasks) return null;

  const next = (Object.entries(onboarding) as [OnboardingTaskKey, boolean][])
    .filter(([, done]) => !done)
    .map(([key]) => onboardingTaskLabels[key])
    .find(Boolean);
  if (!next) return null;

  return (
    <View style={styles.wrap}>
      <SectionHeading
        title="Finish setting up"
        right={
          <Text style={styles.progress}>
            {completedTasks} of {totalTasks}
          </Text>
        }
      />
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        onPress={() => router.push(next.route as any)}
        accessibilityRole="button"
        accessibilityLabel={`${next.label}, ${completedTasks} of ${totalTasks} done`}
      >
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${(completedTasks / totalTasks) * 100}%` },
            ]}
          />
        </View>
        <Text style={styles.next} numberOfLines={1}>
          {next.label}
        </Text>
        <Feather name="chevron-right" size={18} color={Colors.placeholder} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, gap: 10 },
  progress: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    fontVariant: ["tabular-nums"],
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 32 },
  pressed: { opacity: 0.6 },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.borderLight,
    overflow: "hidden",
  },
  fill: { height: 6, backgroundColor: Colors.primary },
  next: {
    flexShrink: 1,
    maxWidth: "60%",
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foreground,
  },
});
