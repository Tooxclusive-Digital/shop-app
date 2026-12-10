import { View, Text, Image, ScrollView, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "@/shared/constants/colors";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { usePlanFeature } from "@/features/subscriptions/hooks/use-plan-feature";
import { useNavContext } from "@/features/more/hooks/use-nav-context";

/** Mirrors the backend's FeatureDiscovery (feature-discovery.service.ts):
 * what anyone in the store has used yet. */
type FeatureDiscovery = {
  quoteSent: boolean;
  creditGiven: boolean;
  /** Missing from older backends: reads as not yet. */
  discountCreated?: boolean;
};

type DoMoreCard = {
  key: string;
  /** The feature's name, small above the title. Everyday actions have none. */
  label?: string;
  title: string;
  body?: string;
  action: string;
  route: string;
  image: string;
};

/** Unsplash photos (Unsplash License) on our CDN, as admin's. */
const IMAGES = "https://cdn.salescenta.com/platform/home-cards/2026-12-09";

function useFeatureDiscovery(storeId: string | null | undefined) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  return useQuery({
    queryKey: ["dashboard", "feature-discovery", storeId],
    enabled: !!storeId && !!session?.backendTokens?.accessToken,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<FeatureDiscovery> => {
      const res = await axios.get("/api/dashboard/feature-discovery", {
        params: { storeId },
      });
      return res.data.data ?? res.data;
    },
  });
}

/**
 * Home's "Do more with SalesCenta" cards, as admin's (#275/#276): every
 * feature this person can use that the store hasn't tried yet, each
 * leaving for good once anyone has. When none are left, everyday actions
 * instead.
 *
 * The web's other cards aren't here: Campaigns and Follow-ups are run on
 * the web (2026-11-05, 2026-12-10), and the till is the POS app.
 */
export function DoMoreCards({
  storeId,
  permissions,
}: {
  storeId: string | null | undefined;
  permissions: readonly string[];
}) {
  const { data: used, isLoading } = useFeatureDiscovery(storeId);
  const { data: nav } = useNavContext();
  const { hasAccess: discountCodes } = usePlanFeature("discountCodes");
  const can = (p: string) => permissions.includes(p);
  // Undefined while loading counts as having products, as the nav does.
  const hasProducts = nav?.capabilities.hasProducts !== false;

  if (isLoading || !used) return null;

  const features: (DoMoreCard | false)[] = [
    !used.discountCreated &&
      hasProducts &&
      discountCodes &&
      can("discounts.create") && {
        key: "discounts",
        label: "Discount codes",
        title: "Run a sale with a code",
        body: "Make a code for a sale or a first order, and see how often it's used.",
        action: "Create a code",
        route: "/(screens)/discounts/new",
        image: `${IMAGES}/discounts.jpg`,
      },
    !used.quoteSent &&
      hasProducts &&
      can("quotes.create") && {
        key: "quotes",
        label: "Quotes",
        title: "Send a quote that becomes an order",
        body: "Price a big order, send it as a PDF, convert it once they agree.",
        action: "Create a quote",
        route: "/(screens)/quotes/new",
        image: `${IMAGES}/quotes.jpg`,
      },
    !used.creditGiven &&
      (can("orders.refund") || can("customers.credit.adjust")) && {
        key: "credit",
        label: "Store credit",
        title: "Give credit instead of cash back",
        body: "Turn a return into credit the customer spends on their next order.",
        action: "Open customers",
        route: "/(drawer)/(tabs)/customers",
        image: `${IMAGES}/credit.jpg`,
      },
  ];
  const everyday: (DoMoreCard | false)[] = [
    hasProducts &&
      can("orders.manual.create") && {
        key: "new-order",
        title: "Take an order",
        action: "New order",
        route: "/(screens)/orders/new",
        image: `${IMAGES}/new-order.jpg`,
      },
    can("products.create") && {
      key: "add-product",
      title: "List something new",
      action: "Add a product",
      route: "/(screens)/products/create",
      image: `${IMAGES}/add-product.jpg`,
    },
    hasProducts &&
      can("quotes.create") && {
        key: "new-quote",
        title: "Price a big order",
        action: "New quote",
        route: "/(screens)/quotes/new",
        image: `${IMAGES}/quotes.jpg`,
      },
  ];

  const isCard = (c: DoMoreCard | false): c is DoMoreCard => !!c;
  const shown = features.filter(isCard);
  const cards = shown.length ? shown : everyday.filter(isCard);
  if (!cards.length) return null;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.sectionLabel}>Do more with SalesCenta</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {cards.map((card) => (
          <Pressable
            key={card.key}
            onPress={() => router.push(card.route as never)}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${card.title}. ${card.action}`}
          >
            <Image source={{ uri: card.image }} style={styles.image} />
            <View style={styles.body}>
              {card.label ? (
                <Text style={styles.label}>{card.label}</Text>
              ) : null}
              <Text style={styles.title} numberOfLines={2}>
                {card.title}
              </Text>
              {card.body ? (
                <Text style={styles.text} numberOfLines={3}>
                  {card.body}
                </Text>
              ) : null}
              <Text style={styles.action}>{card.action} →</Text>
            </View>
          </Pressable>
        ))}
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
  row: { paddingHorizontal: 16, gap: 10, paddingVertical: 4 },
  card: {
    width: 230,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    overflow: "hidden",
  },
  pressed: { opacity: 0.7 },
  image: { width: "100%", height: 120, backgroundColor: Colors.muted },
  body: { padding: 14, gap: 6 },
  label: { fontSize: 11, fontWeight: "600", color: Colors.foregroundMuted },
  title: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  text: { fontSize: 12, lineHeight: 17, color: Colors.foregroundMuted },
  action: { fontSize: 13, fontWeight: "600", color: Colors.primary, marginTop: 2 },
});
