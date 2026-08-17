import { render, fireEvent, waitFor } from "@testing-library/react-native";
import { Text } from "react-native";
import { ScreenErrorBoundary } from "../screen-error-boundary";

function Bomb(): React.ReactNode {
  throw new Error("boom");
}

describe("ScreenErrorBoundary", () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    // Both React's own dev-mode logging and this boundary's own
    // componentDidCatch log to console.error for a thrown child — silence
    // it so the test output isn't full of expected noise.
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("renders children normally when nothing throws", async () => {
    const { getByText } = await render(
      <ScreenErrorBoundary>
        <Text>All good</Text>
      </ScreenErrorBoundary>,
    );
    expect(getByText("All good")).toBeTruthy();
  });

  it("renders the fallback state instead of crashing when a child throws during render", async () => {
    const { getByText } = await render(
      <ScreenErrorBoundary>
        <Bomb />
      </ScreenErrorBoundary>,
    );
    expect(getByText("Something went wrong")).toBeTruthy();
  });

  it("resets back to rendering children when retry is pressed", async () => {
    let shouldThrow = true;
    function MaybeBomb() {
      if (shouldThrow) throw new Error("boom");
      return <Text>Recovered</Text>;
    }

    const { getByText } = await render(
      <ScreenErrorBoundary>
        <MaybeBomb />
      </ScreenErrorBoundary>,
    );
    expect(getByText("Something went wrong")).toBeTruthy();

    // Fix the underlying condition before retrying, same as a real screen
    // recovering because e.g. the data that was missing has since loaded.
    shouldThrow = false;
    fireEvent.press(getByText("Try again"));

    await waitFor(() => {
      expect(getByText("Recovered")).toBeTruthy();
    });
  });
});
