import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from "vitest";
import { proxyJson } from "@/lib/apiProxy";

const KEY = "secret-key-123";
const url = new URL("https://api.example.com/data");

describe("proxyJson", () => {
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("removes api_key and appid from any link in the response", async () => {
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ next: `http://x/?page=1&api_key=${KEY}`, self: `http://x/?appid=${KEY}&q=1` }))
    );

    const res = await proxyJson(url, 60);
    const text = await res.text();

    expect(text).not.toContain(KEY);
    expect(JSON.parse(text)).toEqual({ next: "http://x/?page=1&api_key=REDACTED", self: "http://x/?appid=REDACTED&q=1" });
  });

  it("applies the transform after removing the key", async () => {
    fetchSpy.mockResolvedValue(new Response(JSON.stringify({ link: `http://x/?api_key=${KEY}`, extra: 1 })));

    const res = await proxyJson<{ link: string }>(url, 60, (data) => ({ link: data.link }));

    expect(await res.json()).toEqual({ link: "http://x/?api_key=REDACTED" });
  });

  it("returns 502 when the transform fails", async () => {
    fetchSpy.mockResolvedValue(new Response(JSON.stringify(null)));

    const res = await proxyJson<{ items: unknown[] }>(url, 60, (data) => data.items.length);

    expect(res.status).toBe(502);
  });
});
