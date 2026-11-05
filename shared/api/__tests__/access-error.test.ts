import {
  accessErrorCopy,
  accessErrorKind,
  accessErrorMessage,
} from "../access-error";

const apiError = (status: number, error?: { message?: string; code?: string }) => ({
  message: `Request failed with status code ${status}`,
  response: { status, data: { status: "error", error } },
});

describe("accessErrorKind", () => {
  it("ignores anything that isn't a 402 or 403", () => {
    expect(accessErrorKind(apiError(400, { message: "Bad" }))).toBeNull();
    expect(accessErrorKind(apiError(401))).toBeNull();
    expect(accessErrorKind(new Error("offline"))).toBeNull();
    expect(accessErrorKind(undefined)).toBeNull();
  });

  it("reads a lapsed subscription as lockout", () => {
    expect(accessErrorKind(apiError(402))).toBe("lockout");
    expect(
      accessErrorKind(apiError(403, { code: "SUBSCRIPTION_SUSPENDED" })),
    ).toBe("lockout");
    expect(
      accessErrorKind(apiError(403, { code: "SUBSCRIPTION_INACTIVE" })),
    ).toBe("lockout");
  });

  it("reads plan and quota limits as plan", () => {
    expect(accessErrorKind(apiError(403, { code: "PLAN_LIMIT" }))).toBe("plan");
    expect(accessErrorKind(apiError(403, { code: "QUOTA_LIMIT" }))).toBe(
      "plan",
    );
  });

  it("reads any other 403 as access", () => {
    expect(
      accessErrorKind(
        apiError(403, {
          message: "You don't have permission to perform this action.",
        }),
      ),
    ).toBe("access");
  });
});

describe("accessErrorMessage", () => {
  it("keeps the API's own wording", () => {
    expect(
      accessErrorMessage(
        apiError(403, {
          code: "PLAN_LIMIT",
          message: "Your Growth plan does not include bundles.",
        }),
      ),
    ).toBe("Your Growth plan does not include bundles.");
  });

  it("falls back to a plain sentence, never axios's", () => {
    expect(accessErrorMessage(apiError(403))).toBe(
      "You don't have access to this.",
    );
    expect(accessErrorMessage(apiError(402))).toBe(
      "Your subscription needs renewing.",
    );
  });
});

describe("accessErrorCopy", () => {
  it("tells someone without access who to ask", () => {
    expect(
      accessErrorCopy(
        apiError(403, {
          message: "You don't have permission to perform this action.",
        }),
      ),
    ).toEqual({
      title: "You don't have access to this",
      description:
        "You don't have permission to perform this action. Ask the account owner if you need it.",
    });
  });

  it("is null for errors that aren't about access", () => {
    expect(accessErrorCopy(apiError(500, { message: "Boom" }))).toBeNull();
  });
});
