import { View, Text, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { ExpenseFormScreen } from "@/features/expenses/ui/expense-form-screen";
import { useExpenses } from "@/features/expenses/hooks/use-expenses";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { SkeletonDetailCard } from "@/shared/ui/skeleton";
import { Colors } from "@/shared/constants/colors";

export default function EditExpenseRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // A wide window: this is reached from the list, so the expense is
  // usually already cached — but a direct link to an older one has to
  // find it too.
  const { expenses, isLoading } = useExpenses({ limit: 200 });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Expense" />
        <View style={styles.pad}>
          <SkeletonDetailCard rows={5} />
        </View>
      </SafeAreaView>
    );
  }

  const expense = expenses.find((e) => e.id === id) ?? null;

  // A stale link, or one deleted elsewhere. Said plainly rather than
  // rendering a blank form that would create a second expense on submit.
  if (!expense) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Expense" />
        <View style={styles.pad}>
          <Text style={styles.missing}>This expense no longer exists.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return <ExpenseFormScreen expense={expense} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  pad: { padding: 16 },
  missing: { fontSize: 14, color: Colors.foregroundMuted, textAlign: "center" },
});
