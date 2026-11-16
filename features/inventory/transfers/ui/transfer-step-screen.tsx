import { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Colors } from "@/shared/constants/colors";
import { FormScreen, TextField } from "@/shared/ui/form-screen";
import { QuantityStepper } from "@/shared/ui/quantity-stepper";
import { SwitchRow } from "@/shared/ui/switch-row";
import type {
  TransferDetail,
  TransferDetailItem,
} from "../types/transfer.type";
import {
  useRunTransferStep,
  useTransfer,
  useTransferAbilities,
} from "../hooks/use-transfers";
import { lineName, shortfallOf, stillExpected } from "../lib/transfer-steps";

export type StepPage = "dispatch" | "receive" | "settle";

type Field = {
  key: string;
  label: (t: TransferDetail) => string;
  /** The highest it can go on this line. */
  max: (line: TransferDetailItem, stockOut: boolean) => number;
};

/** Each step's quantities per line, as admin's step page. */
const FIELDS: Record<StepPage, Field[]> = {
  dispatch: [{ key: "quantity", label: () => "Sending", max: (l) => l.quantity }],
  receive: [
    { key: "received", label: () => "Received", max: (l, s) => stillExpected(l, s) },
    { key: "damaged", label: () => "Damaged", max: (l, s) => stillExpected(l, s) },
  ],
  settle: [
    { key: "writeOff", label: () => "Write off", max: (l) => shortfallOf(l) },
    {
      key: "returnToOrigin",
      label: (t) => `Back to ${t.fromLocationName ?? "origin"}`,
      max: (l) => shortfallOf(l),
    },
  ],
};

const TITLE: Record<StepPage, string> = {
  dispatch: "Dispatch",
  receive: "Receive",
  settle: "Settle shortfall",
};

const SUBMIT: Record<StepPage, string> = {
  dispatch: "Dispatch",
  receive: "Record receipt",
  settle: "Settle",
};

/** What a line is at before any input. */
function context(step: StepPage, line: TransferDetailItem, stockOut: boolean) {
  if (step === "dispatch") return `${line.quantity} planned`;
  if (step === "receive") {
    const sent = stockOut ? (line.quantityDispatched ?? 0) : line.quantity;
    return `${sent} sent · ${line.quantityReceived ?? 0} in · ${stillExpected(line, stockOut)} expected`;
  }
  return `${shortfallOf(line)} short${line.quantityDamaged ? ` · ${line.quantityDamaged} damaged` : ""}`;
}

function initial(
  step: StepPage,
  line: TransferDetailItem,
  stockOut: boolean,
): Record<string, number> {
  if (step === "dispatch") return { quantity: line.quantity };
  if (step === "receive") {
    return { received: stillExpected(line, stockOut), damaged: 0 };
  }
  return { writeOff: 0, returnToOrigin: 0 };
}

/**
 * Dispatch, Receive or Settle shortfall as a page: each line with what it's
 * at and this step's quantities, a note, and the step in the bottom bar.
 * Dispatching is done at the origin, receiving at the destination
 * (admin #180, docs/transfers/plan.md).
 */
export function TransferStepScreen({
  transferId,
  step,
}: {
  transferId: string;
  step: StepPage;
}) {
  const { data: transfer, isLoading } = useTransfer(transferId);
  const can = useTransferAbilities(transfer);
  const run = useRunTransferStep(transferId);
  const [values, setValues] = useState<Record<string, Record<string, number>>>(
    {},
  );
  const [notes, setNotes] = useState("");
  const [receiveNow, setReceiveNow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allowed =
    !!transfer &&
    (step === "dispatch"
      ? can.dispatch
      : step === "receive"
        ? can.receive
        : can.settle);
  const stockOut = transfer?.stockOut ?? true;
  const lines = (transfer?.items ?? []).filter((l) =>
    step === "settle"
      ? shortfallOf(l) > 0
      : step === "receive"
        ? stillExpected(l, stockOut) > 0
        : true,
  );

  const valueOf = (line: TransferDetailItem, key: string) =>
    values[line.productVariantId]?.[key] ?? initial(step, line, stockOut)[key];
  const setValue = (line: TransferDetailItem, key: string, n: number) => {
    setError(null);
    setValues((prev) => ({
      ...prev,
      [line.productVariantId]: {
        ...initial(step, line, stockOut),
        ...prev[line.productVariantId],
        [key]: n,
      },
    }));
  };

  // Between stores: products this transfer copied into the destination
  // store, still Draft until someone there checks and publishes them.
  const newDrafts = [
    ...new Map(
      (transfer?.items ?? [])
        .filter(
          (l) =>
            l.toVariantCreated &&
            l.toVariant &&
            l.toVariant.productStatus === "draft",
        )
        .map((l) => [l.toVariant!.productId, l.toVariant!]),
    ).values(),
  ];

  const submit = async () => {
    if (!transfer) return;
    setError(null);
    const note = notes.trim() || undefined;
    let body: object;
    if (step === "dispatch") {
      body = {
        items: lines.map((l) => ({
          productVariantId: l.productVariantId,
          quantity: valueOf(l, "quantity"),
        })),
        notes: note,
        receiveNow: receiveNow || undefined,
      };
    } else if (step === "receive") {
      const items = lines
        .map((l) => ({
          productVariantId: l.productVariantId,
          received: valueOf(l, "received"),
          damaged: valueOf(l, "damaged"),
        }))
        .filter((l) => l.received + l.damaged > 0);
      if (!items.length) return setError("Enter what arrived");
      body = { items, notes: note };
    } else {
      const items = lines
        .map((l) => ({
          productVariantId: l.productVariantId,
          writeOff: valueOf(l, "writeOff"),
          returnToOrigin: valueOf(l, "returnToOrigin"),
        }))
        .filter((l) => l.writeOff + l.returnToOrigin > 0);
      if (!items.length) return setError("Enter what to write off or send back");
      body = { items, notes: note };
    }
    try {
      await run.mutateAsync({
        step: step === "settle" ? "resolve" : step,
        body,
      });
      router.back();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const from = transfer?.fromLocationName ?? "the origin";
  const to = transfer?.toLocationName ?? "the destination";

  return (
    <FormScreen
      title={TITLE[step]}
      submitLabel={SUBMIT[step]}
      onSubmit={submit}
      submitting={run.isPending}
      error={error}
      loading={isLoading}
      missing={
        !transfer
          ? "This transfer isn't here any more."
          : !allowed
            ? "Nothing to do here: this step isn't open on this transfer, or it's for someone at the other location."
            : undefined
      }
    >
      {transfer ? (
        <>
          <Text style={styles.route}>
            {from} → {to}
          </Text>

          {step === "receive" && newDrafts.length > 0 ? (
            <Text style={styles.note}>
              {newDrafts.length === 1
                ? "1 new product came"
                : `${newDrafts.length} new products came`}{" "}
              with this transfer, as drafts in{" "}
              {transfer.toStoreName ?? "this store"}:{" "}
              {newDrafts.map((d) => d.productName ?? "a product").join(", ")}.
              Check their prices and publish them before they sell.
            </Text>
          ) : null}

          <View>
            {lines.map((line, i) => (
              <View
                key={line.id}
                style={[styles.line, i < lines.length - 1 && styles.divider]}
              >
                <Text style={styles.lineName}>{lineName(line)}</Text>
                <Text style={styles.lineMeta}>
                  {context(step, line, stockOut)}
                </Text>
                <View style={styles.fields}>
                  {FIELDS[step].map((f) => (
                    <View key={f.key} style={styles.field}>
                      <Text style={styles.fieldLabel}>{f.label(transfer)}</Text>
                      <QuantityStepper
                        value={valueOf(line, f.key)}
                        onChange={(n) => setValue(line, f.key, n)}
                        min={0}
                        max={f.max(line, stockOut)}
                        itemName={`${f.label(transfer)}: ${lineName(line)}`}
                      />
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>

          {step === "dispatch" && can.sendAndReceive ? (
            <SwitchRow
              label={`Receive it at ${to} now too`}
              hint="For when you're moving it yourself: both steps are recorded under your name."
              value={receiveNow}
              onValueChange={setReceiveNow}
              last
            />
          ) : null}

          <TextField
            label="Note (optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder={
              step === "dispatch"
                ? "Driver, waybill, anything they should know"
                : "Anything worth recording"
            }
            multiline
          />
        </>
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  route: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  note: { fontSize: 13, lineHeight: 18, color: Colors.foregroundMuted },
  line: { paddingVertical: 12, gap: 4 },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  lineName: { fontSize: 15, fontWeight: "500", color: Colors.foreground },
  lineMeta: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    fontVariant: ["tabular-nums"],
  },
  fields: { flexDirection: "row", gap: 16, marginTop: 8, flexWrap: "wrap" },
  field: { gap: 6 },
  fieldLabel: { fontSize: 12, fontWeight: "500", color: Colors.foregroundMuted },
});
