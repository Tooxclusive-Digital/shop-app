import { View, Text, FlatList, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { format, isToday, isYesterday } from "date-fns";
import { Colors } from "@/shared/constants/colors";
import { WashHeader } from "@/shared/ui/wash-header";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useZuriChats } from "../hooks/use-zuri-chat";

function when(iso: string) {
  const d = new Date(iso);
  if (isToday(d)) return format(d, "HH:mm");
  if (isYesterday(d)) return "Yesterday";
  return format(d, "d MMM");
}

/**
 * The AI Assistant's saved chats in this store, newest first, as the web's
 * chats column (backend #256): titled by the first question, kept 90 days,
 * no rename or delete. Tapping one opens it in the assistant.
 */
export function ZuriChatsScreen() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const { data: chats = [], isLoading } = useZuriChats(
    activeStoreId ?? undefined,
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.column, contentWidth]}>
        <WashHeader title="Your chats" />
        <FlatList
          data={chats}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            isLoading ? null : (
              <EmptyState
                icon="message-circle"
                title="No chats yet"
                description="Chats with the AI Assistant are kept here for 90 days."
              />
            )
          }
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() =>
                router.navigate({
                  pathname: "/(screens)/zuri",
                  params: { chat: item.id },
                } as never)
              }
              style={({ pressed }) => [
                styles.row,
                index > 0 && styles.divider,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.title} numberOfLines={2}>
                {item.title || "Untitled chat"}
              </Text>
              <Text style={styles.date}>{when(item.updatedAt)}</Text>
            </Pressable>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  list: { paddingHorizontal: 16, paddingBottom: 32 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
  },
  divider: { borderTopWidth: 1, borderTopColor: Colors.borderLight },
  pressed: { opacity: 0.6 },
  title: { flex: 1, fontSize: 15, color: Colors.foreground },
  date: { fontSize: 13, color: Colors.foregroundMuted },
});
