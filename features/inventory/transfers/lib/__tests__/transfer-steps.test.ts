import {
  inTransferView,
  lineName,
  nextStepLabel,
  shortfallOf,
  stillExpected,
  transferAbilities,
  transferStatusLabel,
  type TransferPerms,
} from "../transfer-steps";
import type {
  TransferDetailItem,
  TransferStatus,
} from "../../types/transfer.type";

const WAREHOUSE = "loc-warehouse";
const LEKKI = "loc-lekki";

const transfer = (status: TransferStatus, requestedBy: string | null = null) => ({
  status,
  fromLocationId: WAREHOUSE,
  toLocationId: LEKKI,
  requestedBy,
});

const ALL: TransferPerms = {
  canCreate: true,
  canDispatch: true,
  canReceive: true,
  canResolve: true,
};
const owner = {
  perms: ALL,
  worksAt: () => true,
  allLocations: true,
  me: "owner",
};
/** Warehouse Staff: create, dispatch and receive, at the warehouse only. */
const warehouseStaff = {
  perms: { ...ALL, canResolve: false },
  worksAt: (id: string) => id === WAREHOUSE,
  allLocations: false,
  me: "ws",
};
/** Sales Lead at Lekki: requests and receives there. */
const salesLead = {
  perms: {
    canCreate: false,
    canDispatch: false,
    canReceive: true,
    canResolve: false,
  },
  worksAt: (id: string) => id === LEKKI,
  allLocations: false,
  me: "lead",
};

describe("transferAbilities", () => {
  it("lets the origin accept or decline a request, not the destination", () => {
    const t = transfer("requested", "lead");
    expect(transferAbilities(t, warehouseStaff)).toMatchObject({
      accept: true,
      decline: true,
      edit: true,
      cancel: true,
    });
    expect(transferAbilities(t, salesLead)).toMatchObject({
      accept: false,
      decline: false,
      // Their own request: they can still change or cancel it.
      edit: true,
      cancel: true,
    });
  });

  it("dispatches a draft only from the origin", () => {
    const t = transfer("pending");
    expect(transferAbilities(t, warehouseStaff).dispatch).toBe(true);
    expect(transferAbilities(t, salesLead).dispatch).toBe(false);
    expect(transferAbilities(t, salesLead).edit).toBe(false);
  });

  it("receives only at the destination, in transit or part received", () => {
    for (const s of ["in_transit", "partially_received"] as const) {
      expect(transferAbilities(transfer(s), salesLead).receive).toBe(true);
      expect(transferAbilities(transfer(s), warehouseStaff).receive).toBe(
        false,
      );
    }
    expect(transferAbilities(transfer("completed"), salesLead).receive).toBe(
      false,
    );
  });

  it("offers send-and-receive to people at every location", () => {
    expect(transferAbilities(transfer("pending"), owner).sendAndReceive).toBe(
      true,
    );
    expect(
      transferAbilities(transfer("pending"), warehouseStaff).sendAndReceive,
    ).toBe(false);
  });

  it("recalls in transit and settles after a part receipt, with resolve", () => {
    expect(transferAbilities(transfer("in_transit"), owner)).toMatchObject({
      recall: true,
      settle: false,
    });
    expect(
      transferAbilities(transfer("partially_received"), owner),
    ).toMatchObject({ recall: false, settle: true });
    expect(
      transferAbilities(transfer("in_transit"), warehouseStaff).recall,
    ).toBe(false);
  });

  it("offers nothing on a finished transfer", () => {
    for (const s of ["completed", "cancelled"] as const) {
      expect(Object.values(transferAbilities(transfer(s), owner))).not.toContain(
        true,
      );
    }
  });

  it("names the step a list row points at", () => {
    expect(nextStepLabel(transferAbilities(transfer("pending"), owner))).toBe(
      "Ready to dispatch",
    );
    expect(
      nextStepLabel(transferAbilities(transfer("in_transit"), salesLead)),
    ).toBe("Ready to receive");
    expect(
      nextStepLabel(transferAbilities(transfer("completed"), owner)),
    ).toBeNull();
  });
});

describe("inTransferView", () => {
  const atLekki = (id: string) => id === LEKKI;
  it("splits a person's incoming from outgoing", () => {
    expect(inTransferView("incoming", transfer("in_transit"), atLekki)).toBe(
      true,
    );
    expect(inTransferView("outgoing", transfer("pending"), atLekki)).toBe(
      false,
    );
    expect(
      inTransferView("outgoing", transfer("pending"), (id) => id === WAREHOUSE),
    ).toBe(true);
    expect(inTransferView("requests", transfer("requested"), atLekki)).toBe(
      true,
    );
    expect(
      inTransferView("in_transit", transfer("partially_received"), atLekki),
    ).toBe(true);
    expect(inTransferView("all", transfer("cancelled"), atLekki)).toBe(true);
  });
});

describe("quantities", () => {
  const line = (q: Partial<TransferDetailItem>): TransferDetailItem => ({
    id: "l1",
    productVariantId: "v1",
    quantity: 10,
    productName: "Brass floor lamp",
    variantTitle: "Default Title",
    sku: "LAMP-BR",
    ...q,
  });

  it("expects what was sent, less what's in, settled or open damaged", () => {
    expect(stillExpected(line({ quantityDispatched: 8 }), true)).toBe(8);
    expect(
      stillExpected(
        line({ quantityDispatched: 8, quantityReceived: 5, quantityDamaged: 1 }),
        true,
      ),
    ).toBe(2);
    // A legacy transfer whose stock never left: the plan, not dispatch.
    expect(stillExpected(line({ quantityDispatched: 0 }), false)).toBe(10);
  });

  it("works out the shortfall when the backend doesn't send it", () => {
    expect(
      shortfallOf(line({ quantityDispatched: 8, quantityReceived: 5 })),
    ).toBe(3);
    expect(shortfallOf(line({ quantityShortfall: 1 }))).toBe(1);
  });

  it("leaves Default Title out of a line's name", () => {
    expect(lineName(line({}))).toBe("Brass floor lamp");
    expect(lineName(line({ variantTitle: "Queen" }))).toBe(
      "Brass floor lamp · Queen",
    );
  });

  it("labels the backend's old status names", () => {
    expect(transferStatusLabel("pending")).toBe("Draft");
    expect(transferStatusLabel("completed")).toBe("Received");
    expect(transferStatusLabel("partially_received")).toBe("Partly received");
  });
});
