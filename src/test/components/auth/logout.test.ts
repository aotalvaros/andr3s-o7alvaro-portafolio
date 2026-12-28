import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { logout } from "@/components/auth/logout";
import { appHttpClient } from "@/core/infrastructure/http/httpClientFactory";

vi.mock("@/core/infrastructure/http/httpClientFactory", () => ({
  appHttpClient: { post: vi.fn() },
}));

const mockPost = vi.mocked(appHttpClient.post);

describe("logout", () => {
  const replace = vi.fn();
  const originalLocation = window.location;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    Object.defineProperty(window, "location", { configurable: true, value: { ...originalLocation, replace } });
    localStorage.setItem("token", "legacy");
    localStorage.setItem("refreshToken", "legacy");
  });

  afterEach(() => {
    Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
    localStorage.clear();
  });

  it("asks the server to delete the httpOnly cookies and goes to the login", async () => {
    mockPost.mockResolvedValue({ ok: true });

    await logout();

    expect(mockPost).toHaveBeenCalledWith("/auth/logout", undefined, { skipErrorToast: true });
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("removes the tokens left in localStorage by the previous version", async () => {
    mockPost.mockResolvedValue({ ok: true });

    await logout();

    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("refreshToken")).toBeNull();
  });

  it("still goes to the login if the server call fails", async () => {
    mockPost.mockRejectedValue(new Error("network"));

    await logout();

    expect(console.error).toHaveBeenCalled();
    expect(localStorage.getItem("token")).toBeNull();
    expect(replace).toHaveBeenCalledWith("/login");
  });
});
