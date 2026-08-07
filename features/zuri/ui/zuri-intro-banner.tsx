import { View, Text, Pressable, Image, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";

export function ZuriIntroBanner() {
  return (
    <Card style={styles.card} padded={false}>
      <Pressable
        style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
        onPress={() => router.push("/(screens)/zuri" as any)}
      >
        <View style={styles.textCol}>
          <View style={styles.badge}>
            <Feather name="zap" size={11} color={Colors.primary} />
            <Text style={styles.badgeText}>AI Assistant</Text>
          </View>

          <Text style={styles.title}>Meet Zuri</Text>
          <Text style={styles.subtitle}>
            Ask about orders, inventory, or how a feature works — Zuri has the
            answers.
          </Text>

          <View style={styles.cta}>
            <Text style={styles.ctaText}>Chat with Zuri</Text>
            <Feather name="arrow-right" size={14} color={Colors.primary} />
          </View>
        </View>

        <Image
          source={require("@/assets/images/zuri-avatar.png")}
          style={styles.avatar}
          resizeMode="contain"
        />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    overflow: "hidden",
    backgroundColor: Colors.card,
  },
  pressable: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  pressed: { opacity: 0.85 },
  textCol: {
    flex: 1,
    gap: 6,
    paddingLeft: 18,
    paddingVertical: 18,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    backgroundColor: Colors.primaryMuted,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.primary,
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.foreground,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.foregroundMuted,
    lineHeight: 17,
    paddingRight: 8,
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  ctaText: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.primary,
  },
  avatar: {
    width: 108,
    height: 140,
    marginRight: 8,
  },
});
