import { renderHook } from "@testing-library/react-native";
import { usePermissionCheck } from "../use-permission-check";

describe("usePermissionCheck", () => {
  it("returns true for a single permission the user has", async () => {
    const { result } = await renderHook(() =>
      usePermissionCheck(["orders.read"], { canReadOrders: "orders.read" }),
    );
    expect(result.current.canReadOrders).toBe(true);
  });

  it("returns false for a single permission the user lacks", async () => {
    const { result } = await renderHook(() =>
      usePermissionCheck([], { canReadOrders: "orders.read" }),
    );
    expect(result.current.canReadOrders).toBe(false);
  });

  it("requires ALL permissions in an array (AND logic)", async () => {
    const { result } = await renderHook(() =>
      usePermissionCheck(["orders.read"], {
        canManageOrders: ["orders.read", "orders.update"],
      }),
    );
    expect(result.current.canManageOrders).toBe(false);
  });

  it("returns true when every permission in the array is present", async () => {
    const { result } = await renderHook(() =>
      usePermissionCheck(["orders.read", "orders.update"], {
        canManageOrders: ["orders.read", "orders.update"],
      }),
    );
    expect(result.current.canManageOrders).toBe(true);
  });

  it("evaluates multiple flags independently", async () => {
    const { result } = await renderHook(() =>
      usePermissionCheck(["orders.read"], {
        canRead: "orders.read",
        canDelete: "orders.delete",
      }),
    );
    expect(result.current.canRead).toBe(true);
    expect(result.current.canDelete).toBe(false);
  });

  it("returns false for every flag when permissions is empty", async () => {
    const { result } = await renderHook(() =>
      usePermissionCheck([], {
        canRead: "orders.read",
        canDelete: "orders.delete",
      }),
    );
    expect(result.current.canRead).toBe(false);
    expect(result.current.canDelete).toBe(false);
  });

  it("ignores permissions not referenced in the map", async () => {
    const { result } = await renderHook(() =>
      usePermissionCheck(["orders.read", "unrelated.permission"], {
        canRead: "orders.read",
      }),
    );
    expect(result.current.canRead).toBe(true);
    expect(Object.keys(result.current)).toEqual(["canRead"]);
  });
});
