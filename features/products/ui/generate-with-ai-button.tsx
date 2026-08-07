import { Pressable, Text, View, ActivityIndicator, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { usePlanFeature } from "@/features/subscriptions/hooks/use-plan-feature";
import {
  describeRequiredPlan,
  FEATURE_MIN_PLAN,
} from "@/features/subscriptions/config/plan-features.map";
import { Colors } from "@/shared/constants/colors";

// Reuses the seoGeneration plan gate — same "AI content tools" tier as
// admin web's GenerateProductContentButton, whether this is generating SEO
// copy or full product content.
export function GenerateWithAiButton({
  label = "Generate with AI",
  onGenerate,
  isGenerating,
  disabled,
}: {
  label?: string;
  onGenerate: () => void;
  isGenerating?: boolean;
  disabled?: boolean;
}) {
  const { hasAccess: eligible } = usePlanFeature("seoGeneration");

  return (
    <View>
      <Pressable
        style={({ pressed }) => [
          styles.btn,
          (disabled || isGenerating || !eligible) && styles.btnDisabled,
          pressed && eligible && !disabled && !isGenerating && styles.btnPressed,
        ]}
        onPress={onGenerate}
        disabled={disabled || isGenerating || !eligible}
      >
        {isGenerating ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : (
          <Feather name="zap" size={14} color={Colors.primary} />
        )}
        <Text style={styles.btnText}>
          {isGenerating ? "Generating…" : label}
        </Text>
      </Pressable>

      {!eligible && (
        <Text style={styles.hint}>
          Requires the {describeRequiredPlan(FEATURE_MIN_PLAN.seoGeneration)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.primaryLight,
    alignSelf: "flex-start",
  },
  btnDisabled: { opacity: 0.5 },
  btnPressed: { opacity: 0.85 },
  btnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  hint: { fontSize: 11, color: Colors.placeholder, marginTop: 4 },
});
