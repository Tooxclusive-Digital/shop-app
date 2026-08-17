import { renderHook } from "@testing-library/react-native";
import { useIsTablet, TABLET_BREAKPOINT } from "../use-is-tablet";

const mockUseWindowDimensions = jest.fn();
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => mockUseWindowDimensions(),
}));

describe("useIsTablet", () => {
  it("returns false below the tablet breakpoint", async () => {
    mockUseWindowDimensions.mockReturnValue({
      width: TABLET_BREAKPOINT - 1,
      height: 1024,
    });
    const { result } = await renderHook(() => useIsTablet());
    expect(result.current).toBe(false);
  });

  it("returns true exactly at the tablet breakpoint", async () => {
    mockUseWindowDimensions.mockReturnValue({
      width: TABLET_BREAKPOINT,
      height: 1024,
    });
    const { result } = await renderHook(() => useIsTablet());
    expect(result.current).toBe(true);
  });

  it("returns true above the tablet breakpoint", async () => {
    mockUseWindowDimensions.mockReturnValue({ width: 1024, height: 1366 });
    const { result } = await renderHook(() => useIsTablet());
    expect(result.current).toBe(true);
  });
});
