import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";
import { useOnboardingChecklist } from "../hooks/use-onboarding-checklist";
import { onboardingTaskLabels } from "../config/onboarding-tasks";
import type { OnboardingTaskKey } from "../types/onboarding.type";

export function OnboardingChecklist() {
  const { onboarding, isLoading, totalTasks, completedTasks, allCompleted } =
    useOnboardingChecklist();

  if (isLoading || !onboarding || allCompleted) return null;
  if (Object.keys(onboarding).length === 0) return null;

  const entries = Object.entries(onboarding) as [OnboardingTaskKey, boolean][];
  const pending = entries.filter(([, done]) => !done);

  if (!pending.length) return null;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Finish setting up your store</Text>
        <Text style={styles.progress}>
          {completedTasks}/{totalTasks}
        </Text>
      </View>

      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${(completedTasks / totalTasks) * 100}%` },
          ]}
        />
      </View>

      <View style={styles.list}>
        {pending.map(([key]) => {
          const task = onboardingTaskLabels[key];
          if (!task) return null;
          return (
            <Pressable
              key={key}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              onPress={() => router.push(task.route as any)}
            >
              <View style={styles.checkCircle} />
              <Text style={styles.rowLabel} numberOfLines={1}>
                {task.label}
              </Text>
              <Feather
                name="chevron-right"
                size={16}
                color={Colors.placeholder}
              />
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  progress: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.muted,
    overflow: "hidden",
  },
  fill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  list: { gap: 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
  },
  pressed: { opacity: 0.6 },
  checkCircle: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  rowLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foreground,
  },
});
