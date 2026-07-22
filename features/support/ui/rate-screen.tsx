import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Linking,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState } from "react";
import { Ionicons, Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";

// TODO: set once the app is live on the App Store (app.json has no iOS
// App Store ID yet since it's assigned at first submission).
const IOS_APP_ID = "YOUR_APP_STORE_ID";
const ANDROID_PACKAGE = "com.salescenta.app"; // matches app.json android.package

const IOS_URL = `https://apps.apple.com/app/id${IOS_APP_ID}?action=write-review`;
const ANDROID_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}&showAllReviews=true`;

const STARS = [1, 2, 3, 4, 5];

export function RateScreen() {
  const contentWidth = useContentWidth();
  const [selected, setSelected] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const handleRate = async () => {
    const url = Platform.OS === "ios" ? IOS_URL : ANDROID_URL;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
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
              MyCenta.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <View style={styles.appIcon}>
                <Feather name="shopping-bag" size={40} color={Colors.primary} />
              </View>
              <Text style={styles.appName}>MyCenta</Text>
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
                <Ionicons name={
                    Platform.OS === "ios"
                      ? "logo-apple"
                      : "logo-google-playstore"
                  }
                  size={20}
                  color="#fff"
                />
                <Text style={styles.storeBtnText}>
                  {Platform.OS === "ios"
                    ? "Rate on App Store"
                    : "Rate on Play Store"}
                </Text>
              </Pressable>

              {/* Show both store links */}
              <View style={styles.bothStores}>
                <Pressable
                  style={({ pressed }) => [
                    styles.storeLink,
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => Linking.openURL(IOS_URL)}
                >
                  <Ionicons
                    name="logo-apple"
                    size={16}
                    color={Colors.placeholder}
                  />
                  <Text style={styles.storeLinkText}>App Store</Text>
                </Pressable>
                <View style={styles.storeLinkDivider} />
                <Pressable
                  style={({ pressed }) => [
                    styles.storeLink,
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => Linking.openURL(ANDROID_URL)}
                >
                  <Ionicons
                    name="logo-google-playstore"
                    size={16}
                    color={Colors.placeholder}
                  />
                  <Text style={styles.storeLinkText}>Play Store</Text>
                </Pressable>
              </View>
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
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  appName: {
    fontSize: 20,
    fontWeight: "700",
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
  bothStores: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  storeLink: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
  },
  storeLinkDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.border,
  },
  storeLinkText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.placeholder,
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
    fontWeight: "700",
    color: Colors.foreground,
  },
  thankYouSub: {
    fontSize: 14,
    color: Colors.placeholder,
    textAlign: "center",
    lineHeight: 21,
  },
});
