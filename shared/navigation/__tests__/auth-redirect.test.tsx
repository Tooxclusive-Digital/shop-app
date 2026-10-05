import { act, render, waitFor } from "@testing-library/react-native";
import { AuthRedirect } from "../auth-redirect";
import { useAuthStore } from "@/shared/store/auth-store";

const mockReplace = jest.fn();
let mockSegments: string[] = [];
let mockStores: {
  stores: { id: string }[];
  isError: boolean;
  isFetchedAfterMount: boolean;
} = { stores: [], isError: false, isFetchedAfterMount: false };

jest.mock("expo-router", () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSegments: () => mockSegments,
  useRootNavigationState: () => ({ key: "root" }),
}));

jest.mock("@/shared/hooks/use-stores", () => ({
  useStores: () => mockStores,
}));

jest.mock("expo-secure-store", () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

function signIn(user: { role?: string; onboardingCompleted?: boolean }) {
  useAuthStore.setState({
    status: "authenticated",
    session: {
      user: { id: "u1", email: "a@b.c", ...user },
      backendTokens: { accessToken: "a", refreshToken: "r", expiresIn: 600 },
    },
  });
}

describe("AuthRedirect", () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSegments = [];
    mockStores = { stores: [], isError: false, isFetchedAfterMount: false };
  });

  afterEach(async () => {
    await act(async () => {
      useAuthStore.setState({ status: "loading", session: null });
    });
  });

  it("sends a signed-out user to the auth screens", async () => {
    useAuthStore.setState({ status: "unauthenticated", session: null });
    mockSegments = ["(drawer)", "(tabs)"];
    await render(<AuthRedirect />);
    expect(mockReplace).toHaveBeenCalledWith("/(auth)/welcome");
  });

  it("sends an owner who hasn't finished setup to setup", async () => {
    signIn({ role: "owner", onboardingCompleted: false });
    mockSegments = ["(drawer)", "(tabs)"];
    await render(<AuthRedirect />);
    expect(mockReplace).toHaveBeenCalledWith("/(screens)/setup");
  });

  it("keeps an owner on setup when the session changes (token refresh)", async () => {
    signIn({ role: "owner", onboardingCompleted: false });
    mockSegments = ["(screens)", "setup"];
    await render(<AuthRedirect />);

    await act(async () => {
      useAuthStore.setState((s) => ({
        session: s.session && {
          ...s.session,
          backendTokens: { ...s.session.backendTokens, accessToken: "new" },
        },
      }));
    });

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("leaves a set-up user where they are", async () => {
    signIn({ role: "owner", onboardingCompleted: true });
    mockSegments = ["(screens)", "orders"];
    await render(<AuthRedirect />);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("moves a set-up owner off setup to the tabs", async () => {
    signIn({ role: "owner", onboardingCompleted: true });
    mockSegments = ["(screens)", "setup"];
    await render(<AuthRedirect />);
    expect(mockReplace).toHaveBeenCalledWith("/(drawer)/(tabs)");
  });

  it("sends an older session with no stores on the server to setup", async () => {
    signIn({ role: "owner" }); // saved before the flag existed
    mockSegments = ["(drawer)", "(tabs)"];
    mockStores = { stores: [], isError: false, isFetchedAfterMount: true };
    await render(<AuthRedirect />);

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/(screens)/setup"),
    );
    expect(useAuthStore.getState().session?.user.onboardingCompleted).toBe(
      false,
    );
  });

  it("trusts the server over a stale 'not set up' flag", async () => {
    signIn({ role: "owner", onboardingCompleted: false });
    mockSegments = ["(screens)", "setup"];
    mockStores = {
      stores: [{ id: "s1" }],
      isError: false,
      isFetchedAfterMount: true,
    };
    await render(<AuthRedirect />);

    await waitFor(() =>
      expect(mockReplace).toHaveBeenLastCalledWith("/(drawer)/(tabs)"),
    );
  });

  it("never sends invited staff to setup", async () => {
    signIn({ role: "staff", onboardingCompleted: false });
    mockSegments = ["(auth)", "login"];
    await render(<AuthRedirect />);
    expect(mockReplace).toHaveBeenCalledWith("/(drawer)/(tabs)");
    expect(mockReplace).not.toHaveBeenCalledWith("/(screens)/setup");
  });
});
