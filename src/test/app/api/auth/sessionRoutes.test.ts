import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from "vitest";
import { NextRequest } from "next/server";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import { POST as logoutPOST } from "@/app/api/auth/logout/route";
import { GET as backendGET, POST as backendPOST, PATCH as backendPATCH } from "@/app/api/backend/[...path]/route";
import { proxy, config as proxyConfig } from "@/proxy";

const SITE = "http://localhost:3000";
const BACKEND = "https://backend.example.com";
const JWT = "header.payload.signature";
const REFRESH = "refresh-token-abc";

let fetchSpy: MockInstance<typeof fetch>;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const request = (path: string, init: { method?: string; body?: unknown; origin?: string | null; cookies?: string; headers?: Record<string, string> } = {}) => {
  const headers: Record<string, string> = { ...init.headers };
  if (init.origin !== null) headers.origin = init.origin ?? SITE;
  if (init.cookies) headers.cookie = init.cookies;
  return new NextRequest(`${SITE}${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : typeof init.body === "string" ? init.body : JSON.stringify(init.body),
  });
};

/** Atributos de una cookie en las cabeceras Set-Cookie de la respuesta. */
const setCookie = (res: Response, name: string) =>
  res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`)) ?? "";

const backend = (path: string, init: Parameters<typeof request>[1] = {}) =>
  ({ GET: backendGET, POST: backendPOST, PATCH: backendPATCH })[(init.method ?? "GET") as "GET" | "POST" | "PATCH"](
    request(`/api/backend/${path}`, init),
    { params: Promise.resolve({ path: path.split("/") }) }
  );

const upstream = (n = 0) => ({ url: String(fetchSpy.mock.calls[n][0]), init: fetchSpy.mock.calls[n][1] as RequestInit });

describe("session routes (httpOnly cookies)", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_BASE_URL", `${BACKEND}/`);
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  describe("POST /api/auth/login", () => {
    const credentials = { email: "admin@example.com", password: "secret123" };

    it("logs in through the backend and stores the tokens only in httpOnly cookies", async () => {
      fetchSpy.mockResolvedValue(json({ token: JWT, refreshToken: REFRESH, message: "Inicio de sesión exitoso", mustChangePassword: false, idUsuario: 7 }));

      const res = await loginPOST(request("/api/auth/login", { method: "POST", body: credentials }));
      const text = await res.text();

      expect(res.status).toBe(200);
      expect(JSON.parse(text)).toEqual({ message: "Inicio de sesión exitoso", mustChangePassword: false });
      expect(text).not.toContain(JWT);
      expect(text).not.toContain(REFRESH);

      expect(upstream().url).toBe(`${BACKEND}/auth/login`);
      expect(JSON.parse(String(upstream().init.body))).toEqual(credentials);

      const token = setCookie(res, "token");
      expect(token).toContain(`token=${JWT}`);
      expect(token).toMatch(/HttpOnly/i);
      expect(token).toMatch(/SameSite=strict/i);
      expect(token).toMatch(/Path=\//);
      expect(token).toMatch(/Max-Age=3600/);
      expect(token).not.toMatch(/Secure/i); // solo en producción

      const refresh = setCookie(res, "refreshToken");
      expect(refresh).toContain(`refreshToken=${REFRESH}`);
      expect(refresh).toMatch(/HttpOnly/i);
      expect(refresh).toMatch(/Max-Age=2592000/);
    });

    it("marks the cookies as Secure in production", async () => {
      vi.stubEnv("NODE_ENV", "production");
      fetchSpy.mockResolvedValue(json({ token: JWT, refreshToken: REFRESH }));

      const res = await loginPOST(request("/api/auth/login", { method: "POST", body: credentials }));

      expect(setCookie(res, "token")).toMatch(/Secure/i);
      expect(setCookie(res, "refreshToken")).toMatch(/Secure/i);
    });

    it("sends only email and password to the backend", async () => {
      fetchSpy.mockResolvedValue(json({ token: JWT, refreshToken: REFRESH }));

      await loginPOST(request("/api/auth/login", { method: "POST", body: { ...credentials, role: "admin", $where: "1" } }));

      expect(JSON.parse(String(upstream().init.body))).toEqual(credentials);
    });

    it.each([
      [401, { error: "Contraseña incorrecta" }, "Contraseña incorrecta"],
      [403, { status: "error", message: "Usuario bloqueado. Contacta al administrador." }, "Usuario bloqueado. Contacta al administrador."],
      [429, {}, "No se pudo iniciar sesión"],
    ])("forwards backend %i with its message and no cookies", async (status, body, message) => {
      fetchSpy.mockResolvedValue(json(body, status));

      const res = await loginPOST(request("/api/auth/login", { method: "POST", body: credentials }));

      expect(res.status).toBe(status);
      expect(await res.json()).toEqual({ error: message });
      expect(res.headers.getSetCookie()).toEqual([]);
    });

    it.each([
      ["backend 500", () => fetchSpy.mockResolvedValue(json({ error: "stack trace" }, 500))],
      ["backend down", () => fetchSpy.mockRejectedValue(new TypeError("fetch failed"))],
      ["response without tokens", () => fetchSpy.mockResolvedValue(json({ message: "ok" }))],
      ["non-string token", () => fetchSpy.mockResolvedValue(json({ token: { a: 1 }, refreshToken: REFRESH }))],
    ])("returns a generic 502 on %s", async (_case, setup) => {
      setup();

      const res = await loginPOST(request("/api/auth/login", { method: "POST", body: credentials }));

      expect(res.status).toBe(502);
      expect(await res.json()).toEqual({ error: "Servicio no disponible" });
      expect(res.headers.getSetCookie()).toEqual([]);
    });

    it("returns 502 when the backend URL is not configured", async () => {
      vi.stubEnv("NEXT_PUBLIC_BASE_URL", "");

      const res = await loginPOST(request("/api/auth/login", { method: "POST", body: credentials }));

      expect(res.status).toBe(502);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it.each([
      ["invalid JSON", "{not json"],
      ["missing password", { email: "admin@example.com" }],
      ["invalid email", { email: "nope", password: "secret123" }],
      ["object as email (NoSQL injection)", { email: { $ne: null }, password: "secret123" }],
      ["password too long", { email: "admin@example.com", password: "x".repeat(101) }],
    ])("rejects %s with 400 without calling the backend", async (_case, body) => {
      const res = await loginPOST(request("/api/auth/login", { method: "POST", body }));

      expect(res.status).toBe(400);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it.each([
      ["another site", "https://evil.example.com"],
      ["no origin", null],
    ])("rejects a request from %s (login CSRF)", async (_case, origin) => {
      const res = await loginPOST(request("/api/auth/login", { method: "POST", body: credentials, origin }));

      expect(res.status).toBe(403);
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  describe("POST /api/auth/logout", () => {
    it("closes the session in the backend and expires both cookies", async () => {
      fetchSpy.mockResolvedValue(new Response(null, { status: 204 }));

      const res = await logoutPOST(request("/api/auth/logout", { method: "POST", cookies: `token=${JWT}; refreshToken=${REFRESH}` }));

      expect(res.status).toBe(200);
      expect(upstream().url).toBe(`${BACKEND}/auth/logout`);
      expect(upstream().init).toMatchObject({ method: "POST", cache: "no-store" });
      expect(JSON.parse(String(upstream().init.body))).toEqual({ refreshToken: REFRESH });
      expect(setCookie(res, "token")).toMatch(/^token=;.*Max-Age=0/i);
      expect(setCookie(res, "refreshToken")).toMatch(/^refreshToken=;.*Max-Age=0/i);
    });

    it("does not call the backend without a refresh token", async () => {
      const res = await logoutPOST(request("/api/auth/logout", { method: "POST", cookies: `token=${JWT}` }));

      expect(res.status).toBe(200);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(setCookie(res, "token")).toMatch(/Max-Age=0/);
    });

    it.each([
      ["the backend is down", () => fetchSpy.mockRejectedValue(new TypeError("fetch failed"))],
      ["the backend fails", () => fetchSpy.mockResolvedValue(json({ error: "x" }, 500))],
    ])("still expires the cookies when %s", async (_case, setup) => {
      setup();

      const res = await logoutPOST(request("/api/auth/logout", { method: "POST", cookies: `refreshToken=${REFRESH}` }));

      expect(res.status).toBe(200);
      expect(setCookie(res, "refreshToken")).toMatch(/Max-Age=0/);
    });

    it("rejects a logout from another site", async () => {
      const res = await logoutPOST(request("/api/auth/logout", { method: "POST", origin: "https://evil.example.com" }));

      expect(res.status).toBe(403);
      expect(res.headers.getSetCookie()).toEqual([]);
    });
  });

  describe("/api/backend/[...path]", () => {
    const session = `token=${JWT}; refreshToken=${REFRESH}`;

    it("forwards an allowed route with the token from the cookie", async () => {
      fetchSpy.mockResolvedValue(json({ status: "success", data: { name: "Andrés" } }));

      const res = await backend("user/profile", { cookies: session });

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ status: "success", data: { name: "Andrés" } });
      expect(upstream().url).toBe(`${BACKEND}/user/profile`);
      expect(upstream().init).toMatchObject({ method: "GET", cache: "no-store", body: undefined });
      expect(upstream().init.headers).toEqual({ Authorization: `Bearer ${JWT}`, "Content-Type": "application/json" });
    });

    it("forwards the body of POST and PATCH", async () => {
      fetchSpy.mockResolvedValue(json({ ok: true }));

      await backend("modules/toggle", { method: "POST", cookies: session, body: { moduleName: "pokemon", status: true } });
      await backend("user/password", { method: "PATCH", cookies: session, body: { currentPassword: "a", newPassword: "b" } });

      expect(upstream(0)).toMatchObject({ url: `${BACKEND}/modules/toggle`, init: { method: "POST", body: '{"moduleName":"pokemon","status":true}' } });
      expect(upstream(1)).toMatchObject({ url: `${BACKEND}/user/password`, init: { method: "PATCH" } });
    });

    it("never forwards the browser's Authorization header or cookies", async () => {
      fetchSpy.mockResolvedValue(json({}));

      await backend("user/profile", { cookies: `${session}; other=x`, headers: { authorization: "Bearer attacker-token", "x-forwarded-for": "1.2.3.4" } });

      expect(upstream().init.headers).toEqual({ Authorization: `Bearer ${JWT}`, "Content-Type": "application/json" });
    });

    it("forwards backend errors with their status and body", async () => {
      fetchSpy.mockResolvedValue(json({ error: "Contraseña actual incorrecta" }, 400));

      const res = await backend("user/password", { method: "PATCH", cookies: session, body: {} });

      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "Contraseña actual incorrecta" });
    });

    it.each([
      ["a route outside the list", "user/create", "POST"],
      ["a method not allowed", "user/profile", "POST"],
      ["block user", "user/123/block", "PATCH"],
      ["path traversal", "../auth/login", "POST"],
      ["encoded traversal", "user/..%2F..%2Fauth", "GET"],
      ["the login itself", "auth/login", "POST"],
      ["the refresh endpoint", "auth/refresh-token", "POST"],
    ])("returns 404 for %s", async (_case, path, method) => {
      const res = await backend(path, { method, cookies: session, body: method === "GET" ? undefined : {} });

      expect(res.status).toBe(404);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("returns 401 without calling the backend when there is no session", async () => {
      const res = await backend("user/profile");

      expect(res.status).toBe(401);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it.each([
      ["another site", "https://evil.example.com"],
      ["no origin", null],
    ])("rejects a change from %s (CSRF)", async (_case, origin) => {
      const res = await backend("modules/toggle", { method: "POST", cookies: session, body: {}, origin });

      expect(res.status).toBe(403);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("allows reading the profile without an Origin header", async () => {
      fetchSpy.mockResolvedValue(json({}));

      const res = await backend("user/profile", { cookies: session, origin: null });

      expect(res.status).toBe(200);
    });

    it("renews an expired token, retries once and updates the cookie", async () => {
      fetchSpy
        .mockResolvedValueOnce(json({ error: "Token inválido" }, 401))
        .mockResolvedValueOnce(json({ token: "new.jwt.token" }))
        .mockResolvedValueOnce(json({ status: "success" }));

      const res = await backend("modules/toggle", { method: "POST", cookies: session, body: { a: 1 } });

      expect(res.status).toBe(200);
      expect(upstream(1).url).toBe(`${BACKEND}/auth/refresh-token`);
      expect(JSON.parse(String(upstream(1).init.body))).toEqual({ refreshToken: REFRESH });
      expect(upstream(2).init).toMatchObject({ method: "POST", body: '{"a":1}' });
      expect((upstream(2).init.headers as Record<string, string>).Authorization).toBe("Bearer new.jwt.token");
      expect(setCookie(res, "token")).toMatch(/^token=new\.jwt\.token;.*HttpOnly/i);
      // Renovación en paralelo: el backend no rota, la cookie del refresh no se toca.
      expect(setCookie(res, "refreshToken")).toBe("");
      expect(await res.text()).not.toContain("new.jwt.token");
    });

    it("stores the rotated refresh token in its httpOnly cookie", async () => {
      fetchSpy
        .mockResolvedValueOnce(json({}, 401))
        .mockResolvedValueOnce(json({ token: "new.jwt.token", refreshToken: "rotated-refresh" }))
        .mockResolvedValueOnce(json({ status: "success" }));

      const res = await backend("user/profile", { cookies: session });
      const text = await res.text();

      expect(res.status).toBe(200);
      expect(setCookie(res, "token")).toMatch(/^token=new\.jwt\.token;/);
      const refresh = setCookie(res, "refreshToken");
      expect(refresh).toMatch(/^refreshToken=rotated-refresh;/);
      expect(refresh).toMatch(/HttpOnly/i);
      expect(refresh).toMatch(/Max-Age=2592000/);
      expect(text).not.toContain("rotated-refresh");
    });

    it("ignores a non-string rotated refresh token", async () => {
      fetchSpy
        .mockResolvedValueOnce(json({}, 401))
        .mockResolvedValueOnce(json({ token: "new.jwt.token", refreshToken: { a: 1 } }))
        .mockResolvedValueOnce(json({}));

      const res = await backend("user/profile", { cookies: session });

      expect(setCookie(res, "refreshToken")).toBe("");
    });

    it("renews directly when the token cookie already expired", async () => {
      fetchSpy.mockResolvedValueOnce(json({ token: "new.jwt.token" })).mockResolvedValueOnce(json({ ok: true }));

      const res = await backend("user/profile", { cookies: `refreshToken=${REFRESH}` });

      expect(res.status).toBe(200);
      expect(upstream(0).url).toBe(`${BACKEND}/auth/refresh-token`);
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it.each([
      ["refresh rejected", () => json({ error: "Refresh token inválido" }, 401)],
      ["refresh without token", () => json({})],
    ])("clears the session when the %s", async (_case, refreshResponse) => {
      fetchSpy.mockResolvedValueOnce(json({}, 401)).mockResolvedValueOnce(refreshResponse());

      const res = await backend("user/profile", { cookies: session });

      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: "Sesión expirada" });
      expect(setCookie(res, "token")).toMatch(/Max-Age=0/);
      expect(setCookie(res, "refreshToken")).toMatch(/Max-Age=0/);
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it("returns the 401 as is when there is no refresh token", async () => {
      fetchSpy.mockResolvedValue(json({ error: "Token inválido" }, 401));

      const res = await backend("user/profile", { cookies: `token=${JWT}` });

      expect(res.status).toBe(401);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it("returns 502 when the backend is down", async () => {
      fetchSpy.mockRejectedValue(new TypeError("fetch failed"));

      const res = await backend("user/profile", { cookies: session });

      expect(res.status).toBe(502);
    });
  });

  describe("proxy.ts (/admin)", () => {
    it("only runs for /admin", () => {
      expect(proxyConfig.matcher).toEqual(["/admin/:path*"]);
    });

    it("redirects to /login when there is no session cookie", () => {
      const res = proxy(request("/admin"));

      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe(`${SITE}/login`);
    });

    it.each([`token=${JWT}`, `refreshToken=${REFRESH}`])("lets the request through with %s", (cookies) => {
      const res = proxy(request("/admin/profile", { cookies }));

      expect(res.headers.get("location")).toBeNull();
      expect(res.headers.get("x-middleware-next")).toBe("1");
    });
  });
});
