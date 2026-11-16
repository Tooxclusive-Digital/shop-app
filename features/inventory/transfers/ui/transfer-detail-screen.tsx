import { useState } from "react";
import { View, Text, StyleSheet, RefreshControl } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { format } from "date-fns";
import { Colors } from "@/shared/constants/colors";
import { useContentWidth } from "@/shared/ui/content-container";
import { BackBar } from "@/shared/ui/back-bar";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { SectionHeading } from "@/shared/ui/section-heading";
import { KeyValueRow } from "@/shared/ui/key-value-row";
import { BottomActionBar } from "@/shared/ui/bottom-action-bar";
import {
  ActionMenuSheet,
  type ActionMenuItem,
} from "@/shared/ui/action-menu-sheet";
import { SkeletonDetailCard, SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import type {
  TransferDetail,
  TransferDetailItem,
} from "../types/transfer.type";
import { useTransfer, useTransferAbilities } from "../hooks/use-transfers";
import {
  lineName,
  shortfallOf,
  transferStatusLabel,
} from "../lib/transfer-steps";
import { TransferAuditList } from "./transfer-audit-list";
import { TransferReasonSheet, type ReasonStep } from "./transfer-reason-sheet";

const page = (id: string, step: string) =>
  `/(screens)/inventory/transfers/${id}/${step}` as any;

/** "Amaka · 10 Nov, 14:02", or just the date when nobody's on record. */
function byAt(name: string | null | undefined, at: string | null | undefined) {
  const when = at ? format(new Date(at), "d MMM, HH:mm") : null;
  return [name, when].filter(Boolean).join(" · ") || "—";
}

/** What a line's quantities say at this point of the transfer. */
function lineFacts(t: TransferDetail, line: TransferDetailItem) {
  const before = t.status === "requested" || t.status === "pending";
  if (before) return { main: line.quantity, facts: [] as string[] };
  const sent =
    t.stockOut === false ? line.quantity : (line.quantityDispatched ?? 0);
  const received = line.quantityReceived ?? 0;
  const facts = [`${sent} sent`];
  if (received > 0 || t.status !== "in_transit") {
    facts.push(`${received} received`);
  }
  if (line.quantityDamaged) facts.push(`${line.quantityDamaged} damaged`);
  const short = shortfallOf(line);
  if (short > 0 && t.status !== "in_transit") facts.push(`${short} short`);
  if (line.quantityWrittenOff) {
    facts.push(`${line.quantityWrittenOff} written off`);
  }
  if (line.quantityReturned) facts.push(`${line.quantityReturned} returned`);
  return {
    main: t.status === "in_transit" ? sent : received,
    facts,
  };
}

/** One line under the route saying whose move it is. */
function statusNote(t: TransferDetail) {
  const from = t.fromLocationName ?? "the origin";
  const to = t.toLocationName ?? "the destination";
  switch (t.status) {
    case "requested":
      return `Asked of ${from}. Nothing moves until it's accepted and dispatched.`;
    case "pending":
      return `A draft at ${from}. Stock leaves when it's dispatched.`;
    case "in_transit":
      return `On its way. Stock arrives at ${to} as it's received.`;
    case "partially_received":
      return `Part received at ${to}. The rest is still expected, or can be settled.`;
    default:
      return null;
  }
}

/**
 * A transfer (redesign record page): the route, who did each step, the
 * lines with what was sent and received, and the activity. The person's
 * next step is the bottom button (Dispatch, Receive, Accept, Settle); the
 * rest are in ⋯. Steps follow admin #180/#181.
 */
export function TransferDetailScreen({ transferId }: { transferId: string }) {
  const contentWidth = useContentWidth();
  const { data: transfer, isLoading, refetch } = useTransfer(transferId);
  const can = useTransferAbilities(transfer);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reasonStep, setReasonStep] = useState<ReasonStep | null>(null);

  const primary = !transfer
    ? undefined
    : can.dispatch
      ? {
          label: "Dispatch",
          onPress: () => router.push(page(transfer.id, "dispatch")),
        }
      : can.receive
        ? {
            label: "Receive",
            onPress: () => router.push(page(transfer.id, "receive")),
          }
        : can.accept
          ? { label: "Accept request", onPress: () => setReasonStep("accept") }
          : can.settle
            ? {
                label: "Settle shortfall",
                onPress: () => router.push(page(transfer.id, "settle")),
              }
            : undefined;
  const secondary =
    transfer && can.edit
      ? {
          label: "Edit items",
          onPress: () => router.push(page(transfer.id, "edit")),
        }
      : undefined;

  const menuItems: ActionMenuItem[] = [];
  if (transfer) {
    if (can.settle && primary?.label !== "Settle shortfall") {
      menuItems.push({
        label: "Settle shortfall",
        icon: "sliders",
        onPress: () => router.push(page(transfer.id, "settle")),
      });
    }
    if (can.decline) {
      menuItems.push({
        label: "Decline request",
        icon: "x-circle",
        destructive: true,
        onPress: () => setReasonStep("decline"),
      });
    }
    if (can.recall) {
      menuItems.push({
        label: "Recall",
        icon: "corner-up-left",
        destructive: true,
        onPress: () => setReasonStep("recall"),
      });
    }
    if (can.cancel) {
      menuItems.push({
        label:
          transfer.status === "requested" ? "Cancel request" : "Cancel transfer",
        icon: "slash",
        destructive: true,
        onPress: () => setReasonStep("cancel"),
      });
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <BackBar
          onMore={menuItems.length ? () => setMenuOpen(true) : undefined}
        />

        {isLoading ? (
          <View style={styles.loading}>
            <SkeletonDetailCard rows={4} />
            <SkeletonList
              count={3}
              bare
              RowComponent={() => <SkeletonListRow lines={2} />}
            />
          </View>
        ) : !transfer ? (
          <Text style={styles.missing}>
            This transfer isn&apos;t here any more.
          </Text>
        ) : (
          <>
            <KeyboardAwareScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={false}
                  onRefresh={refetch}
                  tintColor={Colors.primary}
                />
              }
            >
              <View style={styles.titleBlock}>
                <Text style={styles.title} accessibilityRole="header">
                  {transfer.reference || "Transfer"}
                </Text>
                <Text style={styles.subtitle}>
                  {[
                    transferStatusLabel(transfer.status),
                    transfer.createdAt
                      ? format(new Date(transfer.createdAt), "d MMM yyyy")
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </View>

              <View style={styles.route}>
                <View style={styles.end}>
                  <Text style={styles.endLabel}>
                    {transfer.crossStore && transfer.fromStoreName
                      ? `From · ${transfer.fromStoreName}`
                      : "From"}
                  </Text>
                  <Text style={styles.endName}>
                    {transfer.fromLocationName ?? "—"}
                  </Text>
                </View>
                <Feather
                  name="arrow-right"
                  size={18}
                  color={Colors.placeholder}
                />
                <View style={[styles.end, styles.endRight]}>
                  <Text style={styles.endLabel}>
                    {transfer.crossStore && transfer.toStoreName
                      ? `To · ${transfer.toStoreName}`
                      : "To"}
                  </Text>
                  <Text style={styles.endName}>
                    {transfer.toLocationName ?? "—"}
                  </Text>
                </View>
              </View>
              {statusNote(transfer) ? (
                <Text style={styles.note}>{statusNote(transfer)}</Text>
              ) : null}

              <View style={styles.section}>
                <SectionHeading title="Details" />
                {!!transfer.requestedBy && (
                  <KeyValueRow
                    label="Requested"
                    value={byAt(transfer.requestedByName, transfer.requestedAt)}
                  />
                )}
                {!!transfer.dispatchedAt && (
                  <KeyValueRow
                    label="Dispatched"
                    value={byAt(
                      transfer.dispatchedByName,
                      transfer.dispatchedAt,
                    )}
                  />
                )}
                {transfer.status === "completed" && (
                  <KeyValueRow
                    label="Received"
                    value={byAt(transfer.receivedByName, transfer.completedAt)}
                  />
                )}
                {transfer.status === "cancelled" && (
                  <KeyValueRow
                    label={
                      transfer.requestedBy && !transfer.dispatchedAt
                        ? "Declined or cancelled"
                        : "Cancelled"
                    }
                    value={[
                      byAt(transfer.cancelledByName, transfer.cancelledAt),
                      transfer.cancelReason,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  />
                )}
                {!!transfer.notes && (
                  <KeyValueRow label="Note" value={transfer.notes} />
                )}
                <KeyValueRow
                  label="Created"
                  value={
                    transfer.createdAt
                      ? format(new Date(transfer.createdAt), "d MMM yyyy, HH:mm")
                      : "—"
                  }
                  last
                />
              </View>

              <View style={styles.section}>
                <SectionHeading title={`Items (${transfer.items.length})`} />
                {transfer.items.length === 0 ? (
                  <Text style={styles.muted}>No items</Text>
                ) : (
                  transfer.items.map((line, i) => {
                    const { main, facts } = lineFacts(transfer, line);
                    return (
                      <View
                        key={line.id}
                        style={[
                          styles.line,
                          i < transfer.items.length - 1 && styles.lineDivider,
                        ]}
                      >
                        <View style={styles.lineInfo}>
                          <Text style={styles.lineName}>{lineName(line)}</Text>
                          <Text style={styles.lineMeta}>
                            {[line.sku, ...facts].filter(Boolean).join(" · ")}
                          </Text>
                          {transfer.crossStore &&
                          line.toVariantCreated &&
                          line.toVariant?.productStatus === "draft" ? (
                            <Text style={styles.lineMeta}>
                              New in {transfer.toStoreName ?? "that store"} as a
                              draft
                            </Text>
                          ) : null}
                        </View>
                        <Text style={styles.lineQty}>{main}</Text>
                      </View>
                    );
                  })
                )}
              </View>

              {(transfer.activity?.length ?? 0) > 0 && (
                <View style={styles.section}>
                  <SectionHeading title="Activity" />
                  <TransferAuditList
                    activity={transfer.activity ?? []}
                    fromLocationName={transfer.fromLocationName}
                    toLocationName={transfer.toLocationName}
                  />
                </View>
              )}
            </KeyboardAwareScrollView>

            <BottomActionBar primary={primary} secondary={secondary} />

            <ActionMenuSheet
              open={menuOpen}
              onClose={() => setMenuOpen(false)}
              title={transfer.reference || "Transfer"}
              items={menuItems}
            />
            {reasonStep && (
              <TransferReasonSheet
                transferId={transfer.id}
                step={reasonStep}
                isRequest={transfer.status === "requested"}
                onClose={() => setReasonStep(null)}
              />
            )}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  loading: { padding: 16, gap: 16 },
  missing: {
    padding: 16,
    fontSize: 15,
    color: Colors.foregroundMuted,
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 28 },
  titleBlock: { gap: 2 },
  title: {
    fontSize: 20,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: Colors.foreground,
  },
  subtitle: { fontSize: 13, color: Colors.foregroundMuted },
  route: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: -16,
  },
  end: { flex: 1, gap: 2 },
  endRight: { alignItems: "flex-end" },
  endLabel: { fontSize: 12, color: Colors.foregroundMuted },
  endName: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  note: { fontSize: 13, lineHeight: 18, color: Colors.foregroundMuted },
  section: { gap: 4 },
  muted: { fontSize: 14, color: Colors.foregroundMuted, paddingVertical: 6 },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },
  lineDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  lineInfo: { flex: 1, gap: 2 },
  lineName: { fontSize: 15, fontWeight: "500", color: Colors.foreground },
  lineMeta: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    fontVariant: ["tabular-nums"],
  },
  lineQty: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
});
