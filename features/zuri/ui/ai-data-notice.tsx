import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Colors } from "@/shared/constants/colors";
import { WashHeader } from "@/shared/ui/wash-header";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { Button } from "@/shared/ui/button";
import { AssistantMark } from "@/shared/ui/assistant-mark";

/** Bump the version when what's sent, or who it goes to, changes: everyone
 * is asked again. */
const NOTICE_KEY = "ai-assistant:data-notice:v1";

/**
 * Whether this device has agreed to the AI Assistant's data notice.
 * Undefined while it's being read.
 */
export function useAiDataNotice() {
  const [agreed, setAgreed] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    AsyncStorage.getItem(NOTICE_KEY)
      .then((v) => setAgreed(v === "yes"))
      // Storage unreadable: ask, rather than send without asking.
      .catch(() => setAgreed(false));
  }, []);
  const agree = () => {
    setAgreed(true);
    AsyncStorage.setItem(NOTICE_KEY, "yes").catch(() => {});
  };
  return { agreed, agree };
}

/**
 * Shown once before the AI Assistant is first used. App Review's 5.1.2(i)
 * asks an app to say clearly when personal data goes to a third-party AI,
 * and to ask first: the assistant's answers draw on the store's records,
 * customers included, which go to OpenAI to be answered.
 */
export function AiDataNotice({ onAgree }: { onAgree: () => void }) {
  const contentWidth = useContentWidth();
  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <HeaderWash />
      <View style={[styles.column, contentWidth]}>
        <WashHeader title="AI Assistant" />
        <View style={styles.body}>
          <AssistantMark size={44} />
          <Text style={styles.title}>Before you start</Text>
          <Text style={styles.text}>
            To answer, the AI Assistant sends your question and the store
            records it needs, such as orders, products and customers, to
            OpenAI, the AI provider we use.
          </Text>
          <Text style={styles.text}>
            Its answers can be wrong, so check anything important before you
            act on it.
          </Text>
          <Text
            style={styles.link}
            onPress={() => Linking.openURL("https://www.salescenta.com/privacy")}
            accessibilityRole="link"
          >
            How we handle your data
          </Text>
        </View>
        <View style={styles.actions}>
          <Button onPress={onAgree}>Continue</Button>
          <Button variant="outline" onPress={() => router.back()}>
            Not now
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 24, gap: 12 },
  title: { fontSize: 20, fontWeight: "600", color: Colors.foreground },
  text: { fontSize: 15, lineHeight: 22, color: Colors.foreground },
  link: { fontSize: 15, color: Colors.primary, fontWeight: "600" },
  actions: { paddingHorizontal: 20, paddingBottom: 16, gap: 10 },
});
