import { renderHook } from "@testing-library/react-native";
import type { InternalAxiosRequestConfig } from "axios";
import useAxiosAuth from "../use-axios-auth";
import { axiosInstance } from "../../api/axios";

const mockRefresh = jest.fn();

jest.mock("../use-refresh-token", () => ({
  useRefreshToken: () => mockRefresh,
}));
jest.mock("../../store/auth-store", () => ({
  useAuthStore: () => ({
    session: {
      user: { id: "u1", email: "kemi@example.com" },
      backendTokens: { accessToken: "old", refreshToken: "r", expiresIn: 600 },
    },
  }),
}));

describe("useAxiosAuth: a 401 refreshes the token", () => {
  beforeEach(() => {
    mockRefresh.mockReset();
    // The API: the old token is refused, the new one accepted.
    axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      if (config.headers.Authorization === "Bearer new") {
        return { data: "ok", status: 200, statusText: "OK", headers: {}, config };
      }
      return Promise.reject({ config, response: { status: 401 } });
    };
    renderHook(() => useAxiosAuth());
  });

  it("once for every request that failed meanwhile", async () => {
    let finish: (token: string) => void = () => {};
    mockRefresh.mockReturnValue(
      new Promise<string>((resolve) => {
        finish = resolve;
      }),
    );

    const requests = ["/a", "/b", "/c"].map((url) => axiosInstance.get(url));
    await new Promise((resolve) => setTimeout(resolve, 0));
    finish("new");

    const responses = await Promise.all(requests);
    expect(responses.map((r) => r.data)).toEqual(["ok", "ok", "ok"]);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it("again for a later expiry", async () => {
    mockRefresh.mockResolvedValue("new");
    await axiosInstance.get("/a");
    await axiosInstance.get("/b");
    expect(mockRefresh).toHaveBeenCalledTimes(2);
  });
});
