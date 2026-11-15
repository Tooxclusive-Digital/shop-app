import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { Fonts } from "@/shared/constants/fonts";
import { useAuthStore } from "@/shared/store/auth-store";
import { enterDemo } from "../model/enter-demo";
import { startFree } from "../start-free";

type State = "entering" | "rebuilding" | "busy" | "failed";

const COPY: Record<State, { title: string; text: string }> = {
  entering: {
    title: "Opening Ìtura",
    text: "A made-up Lagos store, set up and trading. Look around and change anything you like.",
  },
  rebuilding: {
    title: "Ìtura is being refreshed",
    text: "The demo store is rebuilt every night. It takes a minute or two.",
  },
  busy: {
    title: "The demo is busy",
    text: "Lots of visits from your network just now. Try again in a few minutes.",
  },
  failed: {
    title: "We couldn't open the demo",
    text: "Check your connection and try again.",
  },
};

/**
 * The demo's front door, in place of the welcome screen: signs the visitor
 * into Ìtura with no sign-up. AuthRedirect then takes them to the tabs, as
 * after a password login.
 *
 * It's also how a visitor gets back in after the nightly rebuild: their
 * old login no longer exists, so the token refresh fails, they're signed
 * out to this screen, and it signs them in again.
 */
export function DemoEnterScreen() {
  const setSession = useAuthStore((s) => s.setSession);
  const signedOut = useAuthStore((s) => s.status === "unauthenticated");
  const [state, setState] = useState<State>("entering");

  const enter = useCallback(() => {
    const fail = () => setState("failed");
    enterDemo().then((result) => {
      if (result.status === "entered") setSession(result.session).catch(fail);
      else setState(result.status);
    }, fail);
  }, [setSession]);

  // Only when signed out. This screen is the stack's first route, so it's
  // mounted under every visit, a signed-in one included: entering on mount
  // signed the visitor in again on every page load.
  useEffect(() => {
    if (signedOut) enter();
  }, [signedOut, enter]);

  // A rebuild takes a minute or two: keep trying meanwhile, so whoever
  // arrives during one gets in without tapping. Only while signed out, as
  // this screen stays mounted under the tabs.
  useEffect(() => {
    if (!signedOut || state !== "rebuilding") return;
    const timer = setInterval(enter, 15_000);
    return () => clearInterval(timer);
  }, [signedOut, state, enter]);

  const retry = () => {
    setState("entering");
    enter();
  };

  const { title, text } = COPY[state];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.text}>{text}</Text>

        {state === "entering" ? (
          <ActivityIndicator color={Colors.primary} style={styles.spinner} />
        ) : (
          <View style={styles.actions}>
            <Button onPress={retry}>Try again</Button>
            <Button variant="outline" onPress={startFree}>
              Start your free store
            </Button>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  body: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  title: {
    fontFamily: Fonts.semiBold,
    fontWeight: "600",
    fontSize: 22,
    lineHeight: 28,
    color: Colors.foreground,
    textAlign: "center",
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.foregroundMuted,
    textAlign: "center",
    marginTop: 8,
  },
  spinner: { marginTop: 28 },
  actions: { gap: 12, marginTop: 28 },
});
