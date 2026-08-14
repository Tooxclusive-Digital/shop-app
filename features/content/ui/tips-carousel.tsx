import { View, Text, Image, ScrollView, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";
import { useContentTips } from "../hooks/use-content-tips";
import type { ContentTipCategory } from "../types/content-tip.type";

const CATEGORY_META: Record<
  ContentTipCategory,
  { label: string; iconName: string; color: string; bg: string }
> = {
  how_to: {
    label: "How-to",
    iconName: "book-open",
    color: Colors.primary,
    bg: Colors.primaryMuted,
  },
  feature_update: {
    label: "What's new",
    iconName: "zap",
    color: Colors.chart2,
    bg: Colors.infoLight,
  },
  testimonial: {
    label: "Success story",
    iconName: "star",
    color: Colors.warning,
    bg: Colors.warningLight,
  },
};

export function TipsCarousel() {
  const { data: tips, isLoading } = useContentTips();

  if (isLoading || !tips.length) return null;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.sectionLabel}>Tips & Updates</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {tips.map((tip) => {
          const meta = CATEGORY_META[tip.category];
          return (
            <Pressable
              key={tip.id}
              disabled={!tip.ctaUrl}
              onPress={() => tip.ctaUrl && WebBrowser.openBrowserAsync(tip.ctaUrl)}
            >
              <Card style={styles.card} padded={false}>
                {tip.imageUrl && (
                  <Image source={{ uri: tip.imageUrl }} style={styles.image} />
                )}
                <View style={styles.cardBody}>
                  <View style={styles.badgeRow}>
                    <View style={[styles.iconBadge, { backgroundColor: meta.bg }]}>
                      <Feather name={meta.iconName as any} size={13} color={meta.color} />
                    </View>
                    <Text style={[styles.categoryLabel, { color: meta.color }]}>
                      {meta.label}
                    </Text>
                  </View>
                  <Text style={styles.title} numberOfLines={2}>
                    {tip.title}
                  </Text>
                  <Text style={styles.body} numberOfLines={3}>
                    {tip.body}
                  </Text>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 4 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    paddingHorizontal: 16,
  },
  row: {
    paddingHorizontal: 16,
    gap: 10,
    paddingVertical: 4,
  },
  card: {
    width: 220,
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: 110,
    backgroundColor: Colors.muted,
  },
  cardBody: {
    padding: 14,
    gap: 8,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  iconBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryLabel: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
  },
  body: {
    fontSize: 12,
    color: Colors.foregroundMuted,
    lineHeight: 17,
  },
});
