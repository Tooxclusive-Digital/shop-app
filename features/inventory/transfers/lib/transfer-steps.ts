import type {
  TransferDetailItem,
  TransferListItem,
  TransferStatus,
} from "../types/transfer.type";

/**
 * A transfer's steps, as admin has them (admin #180/#181,
 * docs/transfers/plan.md). The backend checks every step; these only
 * decide what to show.
 */

/** The backend keeps its old names: pending is a draft, completed received. */
export const TRANSFER_STATUS_LABEL: Record<TransferStatus, string> = {
  requested: "Requested",
  pending: "Draft",
  in_transit: "In transit",
  partially_received: "Partly received",
  completed: "Received",
  cancelled: "Cancelled",
};

export function transferStatusLabel(status: string): string {
  return (
    TRANSFER_STATUS_LABEL[status as TransferStatus] ??
    status.charAt(0).toUpperCase() + status.slice(1)
  );
}

export type TransferStep =
  | "accept"
  | "decline"
  | "cancel"
  | "dispatch"
  | "receive"
  | "resolve"
  | "recall";

/** What the person's role lets them do with transfers. */
export type TransferPerms = {
  canCreate: boolean;
  canDispatch: boolean;
  canReceive: boolean;
  canResolve: boolean;
};

export type TransferAbilities = {
  accept: boolean;
  decline: boolean;
  cancel: boolean;
  edit: boolean;
  dispatch: boolean;
  /** Owner or manager: dispatch and receive in one go. */
  sendAndReceive: boolean;
  receive: boolean;
  settle: boolean;
  recall: boolean;
};

const NONE: TransferAbilities = {
  accept: false,
  decline: false,
  cancel: false,
  edit: false,
  dispatch: false,
  sendAndReceive: false,
  receive: false,
  settle: false,
  recall: false,
};

/**
 * Which steps this person can take on a transfer: their role's permission,
 * and working at that end (people with every location work everywhere).
 */
export function transferAbilities(
  transfer:
    | Pick<
        TransferListItem,
        "status" | "fromLocationId" | "toLocationId" | "requestedBy"
      >
    | null
    | undefined,
  ctx: {
    perms: TransferPerms;
    worksAt: (locationId: string) => boolean;
    allLocations: boolean;
    me: string | null;
  },
): TransferAbilities {
  if (!transfer) return NONE;
  const { perms, worksAt, allLocations, me } = ctx;
  const s = transfer.status;
  const atOrigin = worksAt(transfer.fromLocationId);
  const atDestination = worksAt(transfer.toLocationId);
  const ownRequest =
    s === "requested" && !!me && transfer.requestedBy === me;
  const canChange =
    (s === "requested" && (ownRequest || (perms.canDispatch && atOrigin))) ||
    (s === "pending" && (perms.canCreate || perms.canDispatch) && atOrigin);

  return {
    accept: s === "requested" && perms.canDispatch && atOrigin,
    decline: s === "requested" && perms.canDispatch && atOrigin,
    cancel: canChange,
    edit: canChange,
    dispatch: s === "pending" && perms.canDispatch && atOrigin,
    sendAndReceive:
      s === "pending" && allLocations && perms.canDispatch && perms.canReceive,
    receive:
      (s === "in_transit" || s === "partially_received") &&
      perms.canReceive &&
      atDestination,
    // Once something has been received; before that, a transfer that isn't
    // going ahead is recalled instead.
    settle:
      s === "partially_received" &&
      perms.canResolve &&
      (atOrigin || atDestination),
    recall:
      s === "in_transit" && perms.canResolve && (atOrigin || atDestination),
  };
}

/** The one step a list row points at, if the person has one to do. */
export function nextStepLabel(can: TransferAbilities): string | null {
  if (can.dispatch) return "Ready to dispatch";
  if (can.receive) return "Ready to receive";
  if (can.accept) return "Request to review";
  if (can.settle) return "Shortfall to settle";
  return null;
}

export type TransferView =
  | "all"
  | "requests"
  | "incoming"
  | "outgoing"
  | "in_transit";

const MOVING: TransferStatus[] = ["in_transit", "partially_received"];

/**
 * The list's views. Incoming and outgoing are this person's: on their way
 * to, or still to leave, the locations they work at.
 */
export function inTransferView(
  view: TransferView,
  t: Pick<TransferListItem, "status" | "fromLocationId" | "toLocationId">,
  worksAt: (locationId: string) => boolean,
): boolean {
  switch (view) {
    case "requests":
      return t.status === "requested";
    case "incoming":
      return MOVING.includes(t.status) && worksAt(t.toLocationId);
    case "outgoing":
      return (
        (t.status === "requested" || t.status === "pending") &&
        worksAt(t.fromLocationId)
      );
    case "in_transit":
      return MOVING.includes(t.status);
    default:
      return true;
  }
}

/**
 * Still expected on a receipt: what was sent, less what's in, settled, or
 * reported damaged and not yet settled. As the backend works it out.
 */
export function stillExpected(line: TransferDetailItem, stockOut: boolean) {
  const sent = stockOut ? (line.quantityDispatched ?? 0) : line.quantity;
  const received = line.quantityReceived ?? 0;
  const settled =
    (line.quantityWrittenOff ?? 0) + (line.quantityReturned ?? 0);
  const openDamaged = Math.max(0, (line.quantityDamaged ?? 0) - settled);
  return Math.max(0, sent - received - settled - openDamaged);
}

/** What a manager can still write off or return on a line. */
export function shortfallOf(line: TransferDetailItem) {
  return (
    line.quantityShortfall ??
    Math.max(
      0,
      (line.quantityDispatched ?? 0) -
        (line.quantityReceived ?? 0) -
        (line.quantityWrittenOff ?? 0) -
        (line.quantityReturned ?? 0),
    )
  );
}

/** A line's name as a person would read it ("Default Title" isn't one). */
export function lineName(line: {
  productName: string | null;
  variantTitle: string | null;
  sku?: string | null;
}) {
  const variant =
    line.variantTitle && line.variantTitle !== "Default Title"
      ? line.variantTitle
      : null;
  const name = line.productName ?? line.sku ?? "Deleted product";
  return variant ? `${name} · ${variant}` : name;
}
