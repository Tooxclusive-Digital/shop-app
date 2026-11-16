import { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { Fonts } from "@/shared/constants/fonts";
import UnboxingIllustration from "@/assets/illustrations/unboxing.svg";
import CoffeeIllustration from "@/assets/illustrations/coffee.svg";
import SleekIllustration from "@/assets/illustrations/sleek.svg";
import { IS_DEMO } from "@/features/demo/is-demo";
import { DemoEnterScreen } from "@/features/demo/ui/demo-enter-screen";


const SLIDES = [
  {
    title: "Orders and inventory, sorted automatically",
    description: "Track stock across every location and never oversell again.",
    Illustration: UnboxingIllustration,
  },
  {
    title: "Email and SMS campaigns built right in",
    description:
      "Reach customers with email and SMS campaigns — no extra tools needed.",
    Illustration: CoffeeIllustration,
  },
  {
    title: "Run your whole team from one place",
    description:
      "Add staff, assign roles, and manage multiple stores from one app.",
    Illustration: SleekIllustration,
  },
];

// The demo signs visitors straight in instead (see DemoEnterScreen).
export default function WelcomeScreen() {
  return IS_DEMO ? <DemoEnterScreen /> : <Carousel />;
}

function Carousel() {
  // Live dimensions — stays correct through rotation/Split View, unlike a
  // module-load snapshot.
  const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = useWindowDimensions();
  const CAROUSEL_HEIGHT = SCREEN_HEIGHT * 0.62;
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveIndex(index);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <HeaderWash />

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        style={[styles.carousel, { height: CAROUSEL_HEIGHT }]}
      >
        {SLIDES.map(({ title, description, Illustration }) => (
          <View
            key={title}
            style={[
              styles.slide,
              { width: SCREEN_WIDTH, height: CAROUSEL_HEIGHT },
            ]}
          >
            <View style={styles.textBlock}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.subtitle}>{description}</Text>
            </View>

            <View style={styles.illustrationWrap}>
              <Illustration width="100%" height="100%" />
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.dots}>
        {SLIDES.map((slide, i) => (
          <View
            key={slide.title}
            style={[styles.dot, i === activeIndex && styles.dotActive]}
          />
        ))}
      </View>

      <View style={styles.actions}>
        <Button onPress={() => router.push("/(auth)/login")}>Sign in</Button>
        <Button variant="outline" onPress={() => router.push("/(auth)/signup")}>
          Create account
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  carousel: { flexGrow: 0, marginTop: 64 },
  slide: {

    paddingHorizontal: 24,
    gap: 20,
  },
  textBlock: { gap: 8 },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    lineHeight: 30,
    color: Colors.foreground,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.foregroundMuted,
    lineHeight: 22,
  },
  illustrationWrap: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: 20,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  dotActive: {
    width: 18,
    backgroundColor: Colors.primary,
  },
  actions: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 8,
    gap: 12,
  },
});
