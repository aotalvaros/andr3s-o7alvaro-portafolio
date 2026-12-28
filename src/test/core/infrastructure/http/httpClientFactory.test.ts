import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createAppHttpClient, createHttpClient } from "@/core/infrastructure/http/httpClientFactory";
import { HttpClient } from "@/core/infrastructure/http/HttpClient";
import { LoadingInterceptor } from "@/core/infrastructure/http/interceptors/LoadingInterceptor";
import { ErrorInterceptor } from "@/core/infrastructure/http/interceptors/ErrorInterceptor";
import { SessionInterceptor } from "@/core/infrastructure/http/interceptors/SessionInterceptor";

vi.mock("@/core/infrastructure/http/HttpClient");

const lastCall = () => vi.mocked(HttpClient).mock.calls.at(-1)!;

describe("httpClientFactory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_BASE_URL", "https://backend.example.com");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("creates the public backend client without any auth interceptor", () => {
    createHttpClient();

    const [config, interceptors] = lastCall();
    expect(config).toEqual({
      baseURL: "https://backend.example.com",
      timeout: 60000,
      headers: { "Content-Type": "application/json" },
    });
    expect(interceptors?.map((i) => i.constructor)).toEqual([LoadingInterceptor, ErrorInterceptor]);
  });

  it("creates the same-site /api client with the session interceptor before the error one", () => {
    createAppHttpClient();

    const [config, interceptors] = lastCall();
    expect(config).toMatchObject({ baseURL: "/api", timeout: 60000 });
    expect(interceptors?.map((i) => i.constructor)).toEqual([LoadingInterceptor, SessionInterceptor, ErrorInterceptor]);
  });
});
