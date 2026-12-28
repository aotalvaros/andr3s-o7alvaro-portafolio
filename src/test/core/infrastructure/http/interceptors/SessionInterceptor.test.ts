import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { SessionInterceptor } from "@/core/infrastructure/http/interceptors/SessionInterceptor";

const axiosError = (status: number | undefined, url: string) => ({ response: status ? { status } : undefined, config: { url } });

describe("SessionInterceptor", () => {
  const replace = vi.fn();
  const originalLocation = window.location;
  const setPath = (pathname: string) =>
    Object.defineProperty(window, "location", { configurable: true, value: { pathname, replace } });

  beforeEach(() => {
    vi.clearAllMocks();
    setPath("/admin");
  });

  afterEach(() => {
    Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
  });

  it("sends to the login when a session route answers 401 and rethrows the error", async () => {
    const error = axiosError(401, "/backend/modules/toggle");

    await expect(new SessionInterceptor().onResponseError(error)).rejects.toBe(error);
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it.each([
    ["another status", axiosError(500, "/backend/user/profile")],
    ["a non-session route", axiosError(401, "/auth/login")],
    ["no response", axiosError(undefined, "/backend/user/profile")],
  ])("does not redirect on %s", async (_case, error) => {
    await expect(new SessionInterceptor().onResponseError(error)).rejects.toBe(error);
    expect(replace).not.toHaveBeenCalled();
  });

  it("does not redirect while already on the login page", async () => {
    setPath("/login");

    await expect(new SessionInterceptor().onResponseError(axiosError(401, "/backend/user/profile"))).rejects.toBeDefined();
    expect(replace).not.toHaveBeenCalled();
  });
});
