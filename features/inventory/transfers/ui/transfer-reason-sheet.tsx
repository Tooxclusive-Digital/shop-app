import { useState } from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Button } from "@/shared/ui/button";
import { useRunTransferStep } from "../hooks/use-transfers";

export type ReasonStep = "accept" | "decline" | "cancel" | "recall";

const COPY: Record<
  ReasonStep,
  {
    title: string;
    description: string;
    submit: string;
    label: string;
    destructive?: boolean;
  }
> = {
  accept: {
    title: "Accept this request?",
    description:
      "It becomes a draft you can change before you dispatch it. No stock moves yet.",
    submit: "Accept",
    label: "Note (optional)",
  },
  decline: {
    title: "Decline this request?",
    description: "Whoever asked sees the reason.",
    submit: "Decline",
    label: "Reason",
    destructive: true,
  },
  cancel: {
    title: "Cancel this transfer?",
    description: "Nothing has moved, so no stock changes.",
    submit: "Cancel transfer",
    label: "Reason (optional)",
    destructive: true,
  },
  recall: {
    title: "Recall this transfer?",
    description:
      "Everything dispatched goes back into stock at the origin, and the transfer is cancelled.",
    submit: "Recall",
    label: "Reason (optional)",
    destructive: true,
  },
};

/**
 * Confirms a step that takes no quantities, with a note or reason, as
 * admin's reason modal. Mount it only while open so it starts empty.
 */
export function TransferReasonSheet({
  transferId,
  step,
  isRequest,
  onClose,
}: {
  transferId: string;
  step: ReasonStep;
  /** Cancelling a request rather than a draft. */
  isRequest?: boolean;
  onClose: () => void;
}) {
  const run = useRunTransferStep(transferId);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const copy = COPY[step];
  const title =
    step === "cancel" && isRequest ? "Cancel this request?" : copy.title;
  const submit =
    step === "cancel" && isRequest ? "Cancel request" : copy.submit;

  const confirm = async () => {
    setError(null);
    try {
      await run.mutateAsync({
        step,
        body: { reason: reason.trim() || undefined },
      });
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <SheetModal visible onClose={onClose} keyboardAvoiding>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{copy.description}</Text>
      <View style={styles.body}>
        <Text style={styles.label}>{copy.label}</Text>
        <TextInput
          style={styles.input}
          value={reason}
          onChangeText={(t) => {
            setReason(t);
            setError(null);
          }}
          placeholderTextColor={Colors.placeholder}
          multiline
          accessibilityLabel={copy.label}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          onPress={confirm}
          loading={run.isPending}
          variant={copy.destructive ? "destructive" : "primary"}
        >
          {submit}
        </Button>
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  description: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.foregroundMuted,
  },
  body: { marginTop: 16, gap: 8 },
  label: { fontSize: 13, fontWeight: "600", color: Colors.foregroundMuted },
  input: {
    minHeight: 72,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: Colors.foreground,
    backgroundColor: Colors.background,
    textAlignVertical: "top",
    marginBottom: 6,
  },
  error: { fontSize: 13, color: Colors.error },
});
