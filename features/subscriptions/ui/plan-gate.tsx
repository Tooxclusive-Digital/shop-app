// features/subscriptions/ui/plan-gate.tsx
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  type ViewStyle,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { usePlanFeature } from "../hooks/use-plan-feature";
import type { PlanFeatureKey } from "../config/plan-features.map";

interface PlanGateProps {
  feature: PlanFeatureKey;
  children: React.ReactNode;
  /** "hide" removes content entirely; "lock" shows an upgrade prompt */
  mode?: "hide" | "lock";
  style?: ViewStyle;
}

export function PlanGate({
  feature,
  children,
  mode = "lock",
  style,
}: PlanGateProps) {
  const { hasAccess, isLoading, currentPlan, requiredPlan } =
    usePlanFeature(feature);
  const router = useRouter();

  if (isLoading) return null;
  if (hasAccess) return <>{children}</>;
  if (mode === "hide") return null;

  return (
    <View style={[styles.wrapper, style]}>
      {/* Dimmed children as preview */}
      <View style={styles.preview} pointerEvents="none">
        {children}
      </View>

      {/* Lock overlay */}
      <View style={styles.overlay}>
        <View style={styles.iconWrap}>
          <Feather
            name="lock"
            size={20}
            color={Colors.foregroundMuted}
          />
        </View>
        <Text style={styles.title}>Not available on your plan</Text>
        <Text style={styles.subtitle}>
          Upgrade your account to unlock this feature.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => router.push("/(screens)/billing" as any)}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>Upgrade account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

interface PlanScreenGateProps {
  feature: PlanFeatureKey;
  children: React.ReactNode;
  featureName?: string;
}

/**
 * Full-screen gate for route-level gating. Renders children if access is
 * granted; otherwise shows a centered upgrade prompt that fills the screen.
 */
export function PlanScreenGate({
  feature,
  children,
  featureName,
}: PlanScreenGateProps) {
  const { hasAccess, isLoading, requiredPlan } = usePlanFeature(feature);
  const router = useRouter();

  if (isLoading) return null;
  if (hasAccess) return <>{children}</>;

  const title = featureName
    ? `${featureName} requires ${requiredPlan}`
    : "Not available on your plan";
  const subtitle = featureName
    ? `Upgrade to ${requiredPlan} to unlock ${featureName}.`
    : `This feature isn't included in your current plan.\nUpgrade your account to unlock it.`;

  return (
    <SafeAreaView style={screenStyles.safeArea}>
      <TouchableOpacity
        style={screenStyles.backBtn}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/(drawer)/(tabs)" as any)
        }
        hitSlop={8}
        activeOpacity={0.7}
      >
        <Feather
          name="chevron-left"
          size={20}
          color={Colors.foregroundMuted}
        />
        <Text style={screenStyles.backText}>Back</Text>
      </TouchableOpacity>

      <View style={screenStyles.center}>
        <View style={styles.iconWrap}>
          <Feather
            name="lock"
            size={24}
            color={Colors.foregroundMuted}
          />
        </View>
        <Text style={screenStyles.title}>{title}</Text>
        <Text style={screenStyles.subtitle}>{subtitle}</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => router.push("/(screens)/billing" as any)}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>Upgrade account</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const screenStyles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backText: {
    fontSize: 15,
    color: Colors.foregroundMuted,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
    marginTop: 4,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.foregroundMuted,
    textAlign: "center",
    lineHeight: 20,
  },
});

const styles = StyleSheet.create({
  wrapper: {
    position: "relative",
    overflow: "hidden",
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
  },
  preview: {
    opacity: 0.3,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 8,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 12,
    color: Colors.foregroundMuted,
    textAlign: "center",
    lineHeight: 18,
  },
  button: {
    marginTop: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
});
