// shared/ui/offline-banner.tsx
import { View, Text, StyleSheet, Animated } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { useState, useEffect, useRef } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";

export function OfflineBanner() {
  const insets = useSafeAreaInsets();
  const [isOffline, setIsOffline] = useState(false);
  const [showReconnected, setShowReconnected] = useState(false);
  const slideAnim = useRef(new Animated.Value(-80)).current;
  const isOfflineRef = useRef(false); // ← track with ref, not state

  const show = () => {
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 80,
      friction: 10,
    }).start();
  };

  const hide = () => {
    Animated.timing(slideAnim, {
      toValue: -80,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const offline = !state.isConnected || !state.isInternetReachable;

      if (offline && !isOfflineRef.current) {
        // just went offline
        isOfflineRef.current = true;
        setIsOffline(true);
        setShowReconnected(false);
        show();
      } else if (!offline && isOfflineRef.current) {
        // just came back online
        isOfflineRef.current = false;
        setIsOffline(false);
        setShowReconnected(true);
        show();
        setTimeout(() => {
          setShowReconnected(false);
          hide();
        }, 3000);
      }
    });

    return () => unsubscribe();
  }, []); // ← empty deps, ref handles the state tracking

  if (!isOffline && !showReconnected) return null;

  return (
    <Animated.View
      style={[
        styles.banner,
        showReconnected ? styles.bannerOnline : styles.bannerOffline,
        {
          transform: [{ translateY: slideAnim }],
          paddingTop: insets.top + 8,
        },
      ]}
    >
      <Ionicons
        name={showReconnected ? "wifi-outline" : "cloud-offline-outline"}
        size={14}
        color="#fff"
      />
      <Text style={styles.text}>
        {showReconnected ? "Back online" : "No internet connection"}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 10,
    gap: 6,
  },
  bannerOffline: { backgroundColor: Colors.error },
  bannerOnline: { backgroundColor: Colors.success },
  text: { fontSize: 13, fontWeight: "600", color: "#fff" },
});
