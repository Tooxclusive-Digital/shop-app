import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Linking,
  Image,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState } from "react";
import { Ionicons, Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";

// The Play Store URL is derivable from the package name, so it works
// before the app is even published. The App Store URL needs Apple's
// numeric app ID instead — assigned once the App Store Connect listing
// is created (App Store Connect > Apps > SalesCenta > App Information).
const ANDROID_PACKAGE = "com.salescenta.app"; // matches app.json android.package
const ANDROID_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}&showAllReviews=true`;

const APPLE_APP_ID = "6802128175";
// action=write-review opens straight to the review composer, same as
// showAllReviews=true does for Play above, instead of just the listing.
const IOS_URL = `https://apps.apple.com/app/id${APPLE_APP_ID}?action=write-review`;

const IS_IOS = Platform.OS === "ios";
const STORE_URL = IS_IOS ? IOS_URL : ANDROID_URL;

const STARS = [1, 2, 3, 4, 5];

export function RateScreen() {
  const contentWidth = useContentWidth();
  const [selected, setSelected] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const handleRate = async () => {
    const supported = await Linking.canOpenURL(STORE_URL);
    if (supported) {
      await Linking.openURL(STORE_URL);
      setSubmitted(true);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader title="Rate Our App" />

      <View style={styles.container}>
        {submitted ? (
          <View style={styles.thankYou}>
            <View style={styles.thankYouIcon}>
              <Feather name="heart" size={48} color={Colors.primary} />
            </View>
            <Text style={styles.thankYouTitle}>Thank you!</Text>
            <Text style={styles.thankYouSub}>
              Your review means a lot to us and helps other merchants discover
              SalesCenta.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <Image
                source={require("@/assets/images/icon.png")}
                style={styles.appIcon}
                resizeMode="cover"
              />
              <Text style={styles.appName}>SalesCenta</Text>
              <Text style={styles.prompt}>Enjoying the app? Let us know!</Text>
              <Text style={styles.sub}>
                Your rating helps us improve and reach more merchants.
              </Text>

              {/* Star picker */}
              <View style={styles.stars}>
                {STARS.map((star) => (
                  <Pressable
                    key={star}
                    onPress={() => setSelected(star)}
                    hitSlop={8}
                  >
                    <Feather
                      name="star"
                      size={40}
                      color={star <= selected ? "#f59e0b" : Colors.border}
                    />
                  </Pressable>
                ))}
              </View>

              {selected > 0 && (
                <Text style={styles.ratingLabel}>
                  {selected === 1 && "Poor"}
                  {selected === 2 && "Fair"}
                  {selected === 3 && "Good"}
                  {selected === 4 && "Great"}
                  {selected === 5 && "Excellent!"}
                </Text>
              )}
            </View>

            {/* Store buttons */}
            <View style={styles.storeButtons}>
              <Pressable
                style={({ pressed }) => [
                  styles.storeBtn,
                  pressed && { opacity: 0.8 },
                  selected === 0 && styles.storeBtnDisabled,
                ]}
                onPress={handleRate}
                disabled={selected === 0}
              >
                <Ionicons
                  name={IS_IOS ? "logo-apple-appstore" : "logo-google-playstore"}
                  size={20}
                  color="#fff"
                />
                <Text style={styles.storeBtnText}>
                  {IS_IOS ? "Rate on App Store" : "Rate on Play Store"}
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: {
    flex: 1,
    padding: 16,
    justifyContent: "center",
    gap: 16,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 24,
    alignItems: "center",
    gap: 10,
  },
  appIcon: {
    width: 72,
    height: 72,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  appName: {
    fontSize: 20,
    fontWeight: "600",
    color: Colors.foreground,
  },
  prompt: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
    marginTop: 4,
  },
  sub: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
    lineHeight: 19,
  },
  stars: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
    marginBottom: 4,
  },
  ratingLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#f59e0b",
  },
  storeButtons: { gap: 10 },
  storeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
  },
  storeBtnDisabled: { opacity: 0.4 },
  storeBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
  },
  thankYou: {
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 32,
  },
  thankYouIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  thankYouTitle: {
    fontSize: 24,
    fontWeight: "600",
    color: Colors.foreground,
  },
  thankYouSub: {
    fontSize: 14,
    color: Colors.placeholder,
    textAlign: "center",
    lineHeight: 21,
  },
});
