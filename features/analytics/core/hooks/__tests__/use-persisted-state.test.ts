import { renderHook, waitFor, act } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { usePersistedState } from "../use-persisted-state";

describe("usePersistedState", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("starts with the default value before storage resolves", async () => {
    const { result } = await renderHook(() =>
      usePersistedState("test:key", "default"),
    );
    expect(result.current[0]).toBe("default");
  });

  it("loads and parses a previously stored value", async () => {
    await AsyncStorage.setItem("test:key", JSON.stringify("stored-value"));

    const { result } = await renderHook(() =>
      usePersistedState("test:key", "default"),
    );

    await waitFor(() => {
      expect(result.current[0]).toBe("stored-value");
    });
  });

  it("falls back to the default value when stored JSON is malformed", async () => {
    await AsyncStorage.setItem("test:key", "{not valid json");

    const { result } = await renderHook(() =>
      usePersistedState("test:key", "default"),
    );

    await waitFor(() => {
      expect(result.current[0]).toBe("default");
    });
  });

  it("keeps the default value when nothing is stored yet", async () => {
    const { result } = await renderHook(() =>
      usePersistedState("test:missing-key", "default"),
    );

    // Give the async getItem a tick to resolve (it resolves to null, and the
    // hook is a no-op in that branch) — state should still be "default".
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current[0]).toBe("default");
  });

  it("updates state immediately and persists to storage when set is called", async () => {
    const { result } = await renderHook(() =>
      usePersistedState("test:key", "default"),
    );

    await act(async () => {
      result.current[1]("new-value");
    });

    await waitFor(() => {
      expect(result.current[0]).toBe("new-value");
    });

    await waitFor(async () => {
      const stored = await AsyncStorage.getItem("test:key");
      expect(stored).toBe(JSON.stringify("new-value"));
    });
  });

  it("persists complex values (objects) correctly", async () => {
    const { result } = await renderHook(() =>
      usePersistedState<{ a: number }>("test:object-key", { a: 1 }),
    );

    await act(async () => {
      result.current[1]({ a: 2 });
    });

    await waitFor(async () => {
      const stored = await AsyncStorage.getItem("test:object-key");
      expect(stored).toBe(JSON.stringify({ a: 2 }));
    });
  });
});
