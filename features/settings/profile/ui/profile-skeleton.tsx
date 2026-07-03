import { View, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { SkeletonBox, SkeletonDetailCard } from "@/shared/ui/skeleton";

export function ProfileSkeleton() {
  return (
    <View style={styles.content}>
      <View style={styles.hero}>
        <SkeletonBox width={96} height={96} borderRadius={48} />
        <SkeletonBox height={20} width={160} style={{ marginTop: 12 }} />
        <SkeletonBox height={14} width={200} style={{ marginTop: 6 }} />
        <SkeletonBox
          height={24}
          width={80}
          borderRadius={20}
          style={{ marginTop: 6 }}
        />
      </View>
      <SkeletonDetailCard rows={4} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16 },
  hero: {
    alignItems: "center",
    paddingVertical: 28,
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
