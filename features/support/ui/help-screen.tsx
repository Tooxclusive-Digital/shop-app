import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Linking,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";

if (Platform.OS === "android") {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

const FAQS = [
  {
    q: "How do I add a product to my store?",
    a: "Go to Catalog → Products and tap the + button. Fill in the product name, price, and any variants. You can also add images from your media library.",
  },
  {
    q: "How do I process an order?",
    a: "Open the Orders tab, tap on any order to view its details. From there you can update the status, record payments, and manage fulfillment.",
  },
  {
    q: "How do I set up shipping zones?",
    a: "Go to More → Shipping → Shipping Zones. Create a zone, add locations, then set rates for each zone. Carriers can be configured separately.",
  },
  {
    q: "How do I create an invoice?",
    a: "Go to the Invoices tab and tap the + button. Select a customer, add line items, set the due date, and issue the invoice.",
  },
  {
    q: "Can I have multiple stores?",
    a: "Yes. Tap the store switcher at the top of the screen to switch between stores or create a new one. Each store has its own products, orders, and settings.",
  },
  {
    q: "How do I give staff access?",
    a: "Staff management is available on the web dashboard under Account → Staff. You can assign roles and permissions per store.",
  },
  {
    q: "How do I connect my own domain?",
    a: "From the web dashboard, go to Online Store → Settings → Domains. Add your domain and follow the CNAME instructions provided.",
  },
  {
    q: "Where do I manage my Paystack keys?",
    a: "Go to the web dashboard under Settings → Payments. Each merchant uses their own Paystack secret and public keys.",
  },
];

const CONTACT = [
  {
    label: "Email support",
    icon: "mail" as const,
    color: Colors.primary,
    bg: Colors.primaryLight,
    onPress: () => Linking.openURL("mailto:support@salescenta.com"),
  },
  {
    label: "WhatsApp",
    icon: "message-circle" as const,
    color: "#25D366",
    bg: "#f0fdf4",
    onPress: () => Linking.openURL("https://wa.me/2348000000000"),
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((v) => !v);
  };

  return (
    <View style={faqStyles.item}>
      <Pressable
        style={({ pressed }) => [
          faqStyles.question,
          pressed && { opacity: 0.7 },
        ]}
        onPress={toggle}
      >
        <Text style={faqStyles.questionText}>{q}</Text>
        <Feather
          name={open ? "chevron-up" : "chevron-down"}
          size={18}
          color={Colors.placeholder}
        />
      </Pressable>
      {open && (
        <View style={faqStyles.answer}>
          <Text style={faqStyles.answerText}>{a}</Text>
        </View>
      )}
    </View>
  );
}

export function HelpScreen() {
  const contentWidth = useContentWidth();
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader title="Help & Support" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, contentWidth]}
        showsVerticalScrollIndicator={false}
      >
        {/* Contact options */}
        <Text style={styles.sectionTitle}>Contact Us</Text>
        <View style={styles.contactCard}>
          {CONTACT.map((c, i) => (
            <View key={c.label}>
              <Pressable
                style={({ pressed }) => [
                  styles.contactRow,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={c.onPress}
              >
                <View style={[styles.contactIcon, { backgroundColor: c.bg }]}>
                  <Feather name={c.icon} size={20} color={c.color} />
                </View>
                <Text style={styles.contactLabel}>{c.label}</Text>
                <Feather
                  name="chevron-right"
                  size={16}
                  color={Colors.subtle}
                />
              </Pressable>
              {i < CONTACT.length - 1 && <View style={styles.divider} />}
            </View>
          ))}
        </View>

        {/* FAQ */}
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        <View style={styles.faqCard}>
          {FAQS.map((faq, i) => (
            <View key={faq.q}>
              <FaqItem q={faq.q} a={faq.a} />
              {i < FAQS.length - 1 && <View style={styles.divider} />}
            </View>
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 10 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.foreground,
    paddingHorizontal: 4,
    marginTop: 8,
  },
  contactCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  contactIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  contactLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginLeft: 64,
  },
  faqCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
});

const faqStyles = StyleSheet.create({
  item: { overflow: "hidden" },
  question: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  questionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    lineHeight: 20,
  },
  answer: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    paddingTop: 2,
  },
  answerText: {
    fontSize: 13,
    color: Colors.placeholder,
    lineHeight: 20,
  },
});
