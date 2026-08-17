import { render, fireEvent } from "@testing-library/react-native";
import { Text } from "react-native";
import { router } from "expo-router";
import { PermissionScreenGate } from "../permission-screen-gate";
import { useAuthStore } from "@/shared/store/auth-store";

jest.mock("expo-router", () => ({
  router: {
    canGoBack: jest.fn(() => false),
    back: jest.fn(),
  },
}));

function setAuthState(
  status: "loading" | "authenticated" | "unauthenticated",
  permissions: string[] = [],
) {
  useAuthStore.setState({
    status,
    session:
      status === "authenticated"
        ? ({ user: { permissions }, backendTokens: {} } as any)
        : null,
  });
}

describe("PermissionScreenGate", () => {
  afterEach(() => {
    useAuthStore.setState({ status: "loading", session: null });
  });

  it("renders children while the session status is still loading (no flash of locked state)", async () => {
    setAuthState("loading");
    const { getByText } = await render(
      <PermissionScreenGate anyOf={["products.read"]} name="Products">
        <Text>Screen content</Text>
      </PermissionScreenGate>,
    );
    expect(getByText("Screen content")).toBeTruthy();
  });

  it("renders children when the user has one of the required permissions", async () => {
    setAuthState("authenticated", ["products.read"]);
    const { getByText } = await render(
      <PermissionScreenGate anyOf={["products.read"]} name="Products">
        <Text>Screen content</Text>
      </PermissionScreenGate>,
    );
    expect(getByText("Screen content")).toBeTruthy();
  });

  it("renders children when the user has any one of multiple accepted permissions", async () => {
    setAuthState("authenticated", ["products.delete"]);
    const { getByText } = await render(
      <PermissionScreenGate
        anyOf={["products.read", "products.delete"]}
        name="Products"
      >
        <Text>Screen content</Text>
      </PermissionScreenGate>,
    );
    expect(getByText("Screen content")).toBeTruthy();
  });

  it("renders the locked state when the user has none of the required permissions", async () => {
    setAuthState("authenticated", []);
    const { queryByText, getByText } = await render(
      <PermissionScreenGate anyOf={["products.read"]} name="Products">
        <Text>Screen content</Text>
      </PermissionScreenGate>,
    );
    expect(queryByText("Screen content")).toBeNull();
    expect(getByText("No access to Products")).toBeTruthy();
  });

  it("lowercases the feature name in the locked-state subtitle", async () => {
    setAuthState("authenticated", []);
    const { getByText } = await render(
      <PermissionScreenGate anyOf={["x"]} name="Products">
        <Text>Screen content</Text>
      </PermissionScreenGate>,
    );
    expect(
      getByText(/Your role doesn't include products access/),
    ).toBeTruthy();
  });

  it("does not render a back button when router.canGoBack() is false", async () => {
    (router.canGoBack as jest.Mock).mockReturnValue(false);
    setAuthState("authenticated", []);
    const { queryByRole } = await render(
      <PermissionScreenGate anyOf={["x"]} name="Products">
        <Text>Screen content</Text>
      </PermissionScreenGate>,
    );
    expect(queryByRole("button")).toBeNull();
  });

  it("renders a back button that navigates back when router.canGoBack() is true", async () => {
    (router.canGoBack as jest.Mock).mockReturnValue(true);
    setAuthState("authenticated", []);
    const { getByRole } = await render(
      <PermissionScreenGate anyOf={["x"]} name="Products">
        <Text>Screen content</Text>
      </PermissionScreenGate>,
    );

    const backButton = getByRole("button");
    fireEvent.press(backButton);

    expect(router.back).toHaveBeenCalled();

    (router.canGoBack as jest.Mock).mockReturnValue(false);
  });
});
