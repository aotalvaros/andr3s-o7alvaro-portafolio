import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ABOUT_HTML_URL, getAboutHtml, sanitizeAboutHtml } from "@/lib/aboutContent";

describe("sanitizeAboutHtml", () => {
  it("should convert JSX className to class", () => {
    const html = sanitizeAboutHtml('<p className="text-lg">Hola</p>');

    expect(html).toBe('<p class="text-lg">Hola</p>');
  });

  it("should replace JSX {\" \"} spacers with a space", () => {
    const html = sanitizeAboutHtml('<p>Con más de{" "}<span>5 años</span></p>');

    expect(html).toBe("<p>Con más de <span>5 años</span></p>");
  });

  it("should keep the allowed formatting tags", () => {
    const raw = '<h1 class="a">T</h1><p><strong>b</strong> <em>i</em></p><ul><li>x</li></ul><br />';

    expect(sanitizeAboutHtml(raw)).toBe('<h1 class="a">T</h1><p><strong>b</strong> <em>i</em></p><ul><li>x</li></ul><br />');
  });

  it("should keep safe links", () => {
    const html = sanitizeAboutHtml('<a href="https://github.com" target="_blank" rel="noopener">GitHub</a>');

    expect(html).toBe('<a href="https://github.com" target="_blank" rel="noopener">GitHub</a>');
  });
});

describe("getAboutHtml", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should fetch the remote HTML with ISR revalidation and return it sanitized", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      text: async () => '<p className="x">Contenido</p><script>alert(1)</script>',
    } as Response);

    const html = await getAboutHtml();

    expect(fetch).toHaveBeenCalledWith(ABOUT_HTML_URL, { next: { revalidate: 3600 } });
    expect(html).toBe('<p class="x">Contenido</p>');
  });

  it("should return null when the response is not ok", async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: false, text: async () => "" } as Response);

    expect(await getAboutHtml()).toBeNull();
  });

  it("should return null when the request fails", async () => {
    vi.mocked(fetch).mockRejectedValue(new Error("network"));

    expect(await getAboutHtml()).toBeNull();
  });
});
