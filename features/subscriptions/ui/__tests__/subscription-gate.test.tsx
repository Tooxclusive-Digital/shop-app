import { render } from "@testing-library/react-native";
import { SubscriptionGate } from "../subscription-gate";

const mockReplace = jest.fn();
let mockSegments: string[] = [];
let mockQuery: {
  data?: unknown;
  isSuccess: boolean;
  isFetching: boolean;
} = { isSuccess: false, isFetching: false };

jest.mock("expo-router", () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSegments: () => mockSegments,
}));

jest.mock("../../hooks/use-my-subscription", () => ({
  useMySubscription: () => mockQuery,
}));

const active = {
  status: "active",
  currentPeriodEnd: null,
  plan: { name: "Pro" },
};
const lapsed = {
  status: "past_due",
  currentPeriodEnd: "2020-01-01T00:00:00.000Z",
  trialEndsAt: null,
  plan: { name: "Pro" },
};

describe("SubscriptionGate", () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSegments = ["(drawer)", "(tabs)"];
  });

  it("does nothing while the query has no answer (cache restoring, offline)", async () => {
    // What React Query reports while the persisted cache restores:
    // pending, not fetching, no data, no error.
    mockQuery = { data: undefined, isSuccess: false, isFetching: false };
    await render(<SubscriptionGate />);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("waits for a refetch in flight rather than acting on cached data", async () => {
    mockQuery = { data: lapsed, isSuccess: true, isFetching: true };
    await render(<SubscriptionGate />);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("leaves a usable account where it is", async () => {
    mockQuery = { data: active, isSuccess: true, isFetching: false };
    await render(<SubscriptionGate />);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("sends a lapsed account to the lapsed screen", async () => {
    mockQuery = { data: lapsed, isSuccess: true, isFetching: false };
    await render(<SubscriptionGate />);
    expect(mockReplace).toHaveBeenCalledWith("/(screens)/subscription-lapsed");
  });

  it("takes a usable account off a lockout screen", async () => {
    mockSegments = ["(screens)", "subscription-lapsed"];
    mockQuery = { data: active, isSuccess: true, isFetching: false };
    await render(<SubscriptionGate />);
    expect(mockReplace).toHaveBeenCalledWith("/(drawer)/(tabs)");
  });

  it("leaves a lapsed account on billing", async () => {
    mockSegments = ["(screens)", "billing"];
    mockQuery = { data: lapsed, isSuccess: true, isFetching: false };
    await render(<SubscriptionGate />);
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
