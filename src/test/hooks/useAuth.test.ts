import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";
import { useAuth, PROFILE_KEY } from "@/hooks/useAuth";
import { getUserProfile } from "@/services/user/user.service";
import type { User } from "@/core/domain/entities/User";

vi.mock("@/services/user/user.service");

const mockGetUserProfile = vi.mocked(getUserProfile);

const user = { _id: "user-1", email: "test@example.com", name: "Test User", role: "admin" } as unknown as User;

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  return { client, ...renderHook(() => useAuth(), { wrapper }) };
};

describe("useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("is authenticated when the profile responds", async () => {
    mockGetUserProfile.mockResolvedValue(user);

    const { result } = setup();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current).toMatchObject({ user, isAuthenticated: true, isInitialized: true });
    expect(mockGetUserProfile).toHaveBeenCalledTimes(1);
  });

  it("is not authenticated when the profile fails (401, no session)", async () => {
    mockGetUserProfile.mockRejectedValue(new Error("No autorizado"));

    const { result } = setup();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current).toMatchObject({ user: null, isAuthenticated: false, isInitialized: true });
  });

  it("does not read any token in the browser", async () => {
    mockGetUserProfile.mockResolvedValue(user);
    const getItem = vi.spyOn(Storage.prototype, "getItem");

    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(getItem).not.toHaveBeenCalledWith("token");
    expect(result.current).not.toHaveProperty("clearAuth");
  });

  it("caches the profile under PROFILE_KEY", async () => {
    mockGetUserProfile.mockResolvedValue(user);

    const { result, client } = setup();
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    expect(client.getQueryData([PROFILE_KEY])).toEqual(user);
  });
});
