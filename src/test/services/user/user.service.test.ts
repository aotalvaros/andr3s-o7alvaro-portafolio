import { describe, it, expect, vi, beforeEach } from "vitest";
import { getUserProfile, updateUserPassword, updateUserProfile } from "@/services/user/user.service";
import { appHttpClient } from "@/core/infrastructure/http/httpClientFactory";

vi.mock("@/core/infrastructure/http/httpClientFactory", () => ({
  appHttpClient: { get: vi.fn(), patch: vi.fn() },
}));

const client = vi.mocked(appHttpClient);

describe("user.service (via /api/backend)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("gets the profile without an error toast and returns its data", async () => {
    client.get.mockResolvedValue({ status: "success", data: { name: "Andrés" } });

    await expect(getUserProfile()).resolves.toEqual({ name: "Andrés" });
    expect(client.get).toHaveBeenCalledWith("/backend/user/profile", { skipErrorToast: true });
  });

  it("updates the profile and the password", async () => {
    client.patch.mockResolvedValue(undefined);

    await updateUserProfile({ name: "Nuevo" });
    await updateUserPassword({ currentPassword: "a", newPassword: "b" });

    expect(client.patch).toHaveBeenNthCalledWith(1, "/backend/user/profile", { name: "Nuevo" });
    expect(client.patch).toHaveBeenNthCalledWith(2, "/backend/user/password", { currentPassword: "a", newPassword: "b" });
  });
});
