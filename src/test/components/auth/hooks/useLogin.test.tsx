import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { useLogin } from "@/components/auth/hook/useLogin";
import { appHttpClient } from "@/core/infrastructure/http/httpClientFactory";
import { useLoadingStore } from "@/store/loadingStore";
import { PROFILE_KEY } from "@/hooks/useAuth";

vi.mock("@/core/infrastructure/http/httpClientFactory", () => ({
  appHttpClient: { post: vi.fn() },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), warning: vi.fn() } }));
vi.mock("@/store/loadingStore", () => ({ useLoadingStore: vi.fn() }));

const mockPost = vi.mocked(appHttpClient.post);
const setLoading = vi.fn();

const setup = () => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  client.setQueryData([PROFILE_KEY], null);
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return { client, ...renderHook(() => useLogin(), { wrapper: Wrapper }) };
};

const credentials = { email: "admin@example.com", password: "secret123" };

describe("useLogin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(useLoadingStore).mockImplementation(((selector: (s: { setLoading: typeof setLoading }) => unknown) =>
      selector({ setLoading })) as unknown as typeof useLoadingStore);
  });

  it("posts the credentials to the Next login route", async () => {
    mockPost.mockResolvedValue({ message: "Inicio de sesión exitoso", mustChangePassword: false });
    const { result } = setup();

    await act(() => result.current.auth(credentials));

    expect(mockPost).toHaveBeenCalledWith("/auth/login", credentials);
    expect(toast.success).toHaveBeenCalledWith("Inicio de sesión exitoso");
    expect(toast.warning).not.toHaveBeenCalled();
  });

  it("does not store any token in the browser", async () => {
    mockPost.mockResolvedValue({ message: "ok", mustChangePassword: false });
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const { result } = setup();

    await act(() => result.current.auth(credentials));

    expect(setItem).not.toHaveBeenCalled();
    expect(document.cookie).not.toContain("token");
  });

  it("removes legacy tokens but keeps the cached profile (no second navigation)", async () => {
    localStorage.setItem("token", "legacy");
    localStorage.setItem("refreshToken", "legacy");
    mockPost.mockResolvedValue({ message: "ok", mustChangePassword: false });
    const { result, client } = setup();

    await act(() => result.current.auth(credentials));

    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("refreshToken")).toBeNull();
    // Si se borrara, PublicRoute volvería a pedir el perfil y navegaría a /admin
    // al mismo tiempo que useLoginForm.
    expect(client.getQueryData([PROFILE_KEY])).toBeNull();
  });

  it("warns when the password must be changed and uses a default message", async () => {
    mockPost.mockResolvedValue({ message: "", mustChangePassword: true });
    const { result } = setup();

    await act(() => result.current.auth(credentials));

    expect(toast.success).toHaveBeenCalledWith("Inicio de sesión exitoso");
    expect(toast.warning).toHaveBeenCalledWith("Debes cambiar tu contraseña antes de continuar.");
  });

  it("propagates login errors without touching the session", async () => {
    mockPost.mockRejectedValue(new Error("Contraseña incorrecta"));
    const { result, client } = setup();

    await expect(act(() => result.current.auth(credentials))).rejects.toThrow("Contraseña incorrecta");
    expect(toast.success).not.toHaveBeenCalled();
    expect(client.getQueryData([PROFILE_KEY])).toBeNull();
  });

  it("reports the loading state", async () => {
    let resolve!: (value: unknown) => void;
    mockPost.mockReturnValue(new Promise((r) => (resolve = r)));
    const { result } = setup();

    let pending!: Promise<unknown>;
    act(() => {
      pending = result.current.auth(credentials);
    });
    await waitFor(() => expect(setLoading).toHaveBeenCalledWith(true));

    await act(async () => {
      resolve({ message: "ok", mustChangePassword: false });
      await pending;
    });
    await waitFor(() => expect(setLoading).toHaveBeenLastCalledWith(false));
  });
});
