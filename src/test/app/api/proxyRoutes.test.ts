import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from "vitest";
import { NextRequest } from "next/server";
import { GET as weatherGET } from "@/app/api/weather/[endpoint]/route";
import { GET as asteroidsGET } from "@/app/api/nasa/asteroids/route";
import { GET as asteroidByIdGET } from "@/app/api/nasa/asteroids/[id]/route";
import { GET as marsPhotosGET } from "@/app/api/nasa/mars-photos/route";

const NASA_KEY = "nasa-secret-key-123";
const WEATHER_KEY = "openweather-secret-key-456";

let fetchSpy: MockInstance<typeof fetch>;

const req = (path: string) => new NextRequest(`http://localhost${path}`);

const callWeather = (endpoint: string, query = "") =>
  weatherGET(req(`/api/weather/${endpoint}${query}`), { params: Promise.resolve({ endpoint }) });

const callAsteroid = (id: string) =>
  asteroidByIdGET(req(`/api/nasa/asteroids/${id}`), { params: Promise.resolve({ id }) });

/** URL que el handler pidió a la API externa. */
const upstreamUrl = () => new URL(String(fetchSpy.mock.calls[0][0]));
const upstreamInit = () => fetchSpy.mock.calls[0][1] as RequestInit & { next?: { revalidate: number } };

const okJson = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

describe("API proxy routes", () => {
  beforeEach(() => {
    vi.stubEnv("NASA_API_KEY", NASA_KEY);
    vi.stubEnv("OPENWEATHER_API_KEY", WEATHER_KEY);
    fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(okJson({ ok: true }));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  describe("/api/weather/[endpoint]", () => {
    it.each([
      ["weather", "/data/2.5/weather", 600, { units: "metric", lang: "sp" }],
      ["forecast", "/data/2.5/forecast", 3600, { units: "metric", lang: "sp" }],
      ["air_pollution", "/data/2.5/air_pollution", 3600, { lang: "es" }],
    ])("proxies %s with the server key and cache", async (endpoint, path, revalidate, extra) => {
      fetchSpy.mockResolvedValue(okJson({ temp: 20 }));

      const res = await callWeather(endpoint, "?lat=6.24&lon=-75.57");

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ temp: 20 });
      const url = upstreamUrl();
      expect(url.origin).toBe("https://api.openweathermap.org");
      expect(url.pathname).toBe(path);
      expect(Object.fromEntries(url.searchParams)).toEqual({
        lat: "6.24",
        lon: "-75.57",
        ...extra,
        appid: WEATHER_KEY,
      });
      expect(upstreamInit().next).toEqual({ revalidate });
    });

    it("proxies city search to geo/direct limited to 5 results", async () => {
      await callWeather("geo", "?q=" + encodeURIComponent("San José"));

      const url = upstreamUrl();
      expect(url.origin + url.pathname).toBe("https://api.openweathermap.org/geo/1.0/direct");
      expect(url.searchParams.get("q")).toBe("San José");
      expect(url.searchParams.get("limit")).toBe("5");
      expect(url.searchParams.get("appid")).toBe(WEATHER_KEY);
    });

    it.each(["onecall", "constructor", "__proto__", "toString", "..", "http:", ""])(
      "returns 404 for endpoint %j and never calls the API",
      async (endpoint) => {
        const res = await callWeather(endpoint, "?lat=1&lon=1");

        expect(res.status).toBe(404);
        expect(fetchSpy).not.toHaveBeenCalled();
      }
    );

    it.each([
      ["missing", ""],
      ["only lat", "?lat=1"],
      ["not a number", "?lat=abc&lon=1"],
      ["lat out of range", "?lat=91&lon=1"],
      ["lon out of range", "?lat=1&lon=-181"],
      ["infinite", "?lat=Infinity&lon=1"],
      ["empty", "?lat=&lon="],
    ])("returns 400 for invalid coordinates (%s)", async (_case, query) => {
      const res = await callWeather("weather", query);

      expect(res.status).toBe(400);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it.each(["", "?q=a", "?q=" + "x".repeat(101)])("returns 400 for invalid city query %j", async (query) => {
      const res = await callWeather("geo", query);

      expect(res.status).toBe(400);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("ignores key, units or host params sent by the client", async () => {
      await callWeather("weather", "?lat=1&lon=1&appid=attacker&units=imperial&host=evil.com");

      const url = upstreamUrl();
      expect(url.origin).toBe("https://api.openweathermap.org");
      expect(url.searchParams.get("appid")).toBe(WEATHER_KEY);
      expect(url.searchParams.get("units")).toBe("metric");
      expect(url.searchParams.has("host")).toBe(false);
    });
  });

  describe("upstream errors", () => {
    it.each([
      [429, 429],
      [404, 404],
      [401, 502],
      [500, 502],
    ])("maps upstream %i to %i without leaking the key", async (upstream, expected) => {
      fetchSpy.mockResolvedValue(
        new Response(JSON.stringify({ message: `bad key ${WEATHER_KEY}` }), { status: upstream })
      );

      const res = await callWeather("weather", "?lat=1&lon=1");
      const text = await res.text();

      expect(res.status).toBe(expected);
      expect(text).not.toContain(WEATHER_KEY);
      expect(JSON.parse(text)).toEqual({ error: "Upstream error" });
    });

    it("removes an OpenWeather appid echoed in a response", async () => {
      fetchSpy.mockResolvedValue(okJson({ url: `https://api.openweathermap.org/x?appid=${WEATHER_KEY}` }));

      const res = await callWeather("weather", "?lat=1&lon=1");

      expect(await res.text()).not.toContain(WEATHER_KEY);
    });

    it("returns 502 when the API answers with invalid JSON", async () => {
      fetchSpy.mockResolvedValue(new Response("<html>oops</html>", { status: 200 }));

      const res = await callWeather("weather", "?lat=1&lon=1");

      expect(res.status).toBe(502);
    });

    it("returns 502 when the API is unreachable, without leaking the URL", async () => {
      fetchSpy.mockRejectedValue(new Error(`connect failed https://api.nasa.gov/?api_key=${NASA_KEY}`));

      const res = await asteroidsGET(req("/api/nasa/asteroids?start=2026-12-17"));
      const text = await res.text();

      expect(res.status).toBe(502);
      expect(text).not.toContain(NASA_KEY);
    });
  });

  describe("/api/nasa/asteroids (weekly feed)", () => {
    const neo = (id: string, date: string, full: string, extra: object = {}) => ({
      id,
      name: `(${id})`,
      neo_reference_id: id,
      is_potentially_hazardous_asteroid: false,
      is_sentry_object: false,
      links: { self: `http://api.nasa.gov/neo/rest/v1/neo/${id}?api_key=${NASA_KEY}` },
      estimated_diameter: { meters: { estimated_diameter_min: 10, estimated_diameter_max: 22.5 }, kilometers: {} },
      close_approach_data: [
        {
          close_approach_date: date,
          close_approach_date_full: full,
          epoch_date_close_approach: 1,
          miss_distance: { kilometers: "6417364.98", lunar: "16.67", astronomical: "0.04" },
          relative_velocity: { kilometers_per_hour: "37490.4", kilometers_per_second: "10.41" },
          orbiting_body: "Earth",
        },
      ],
      ...extra,
    });

    it("asks NASA for the 7-day feed with the server key and 1h cache", async () => {
      fetchSpy.mockResolvedValue(okJson({ near_earth_objects: {} }));

      const res = await asteroidsGET(req("/api/nasa/asteroids?start=2026-12-17"));

      expect(res.status).toBe(200);
      const url = upstreamUrl();
      expect(url.origin + url.pathname).toBe("https://api.nasa.gov/neo/rest/v1/feed");
      expect(Object.fromEntries(url.searchParams)).toEqual({ start_date: "2026-12-17", end_date: "2026-12-23", api_key: NASA_KEY });
      expect(upstreamInit().next).toEqual({ revalidate: 3600 });
      expect(await res.json()).toEqual({ start: "2026-12-17", end: "2026-12-23", items: [] });
    });

    it("computes the end date across months and leap years", async () => {
      fetchSpy.mockResolvedValue(okJson({}));

      await asteroidsGET(req("/api/nasa/asteroids?start=2028-02-26"));

      expect(upstreamUrl().searchParams.get("end_date")).toBe("2028-03-03");
    });

    it("ignores a client api_key or end_date", async () => {
      fetchSpy.mockResolvedValue(okJson({}));

      await asteroidsGET(req("/api/nasa/asteroids?start=2026-12-17&api_key=attacker&end_date=2027-12-31"));

      expect(Object.fromEntries(upstreamUrl().searchParams)).toEqual({ start_date: "2026-12-17", end_date: "2026-12-23", api_key: NASA_KEY });
    });

    it("flattens the days, keeps only the UI fields and sorts by approach time", async () => {
      fetchSpy.mockResolvedValue(
        okJson({
          links: { next: `http://api.nasa.gov/neo/rest/v1/feed?api_key=${NASA_KEY}` },
          element_count: 3,
          near_earth_objects: {
            "2026-12-18": [neo("2", "2026-12-18", "2026-Dec-18 07:12", { is_potentially_hazardous_asteroid: true })],
            "2026-12-17": [neo("3", "2026-12-17", "2026-Dec-17 23:59"), neo("1", "2026-12-17", "2026-Dec-17 01:00")],
          },
        })
      );

      const res = await asteroidsGET(req("/api/nasa/asteroids?start=2026-12-17"));
      const text = await res.text();
      const body = JSON.parse(text);

      expect(text).not.toContain(NASA_KEY);
      expect(body.items.map((a: { id: string }) => a.id)).toEqual(["1", "3", "2"]);
      expect(body.items[2]).toEqual({
        id: "2",
        name: "(2)",
        date: "2026-12-18",
        time: "07:12",
        diameterMinM: 10,
        diameterMaxM: 22.5,
        missKm: 6417364.98,
        missLunar: 16.67,
        velocityKmh: 37490.4,
        hazardous: true,
      });
    });

    it("drops objects without id or approach date and fills missing fields with defaults", async () => {
      fetchSpy.mockResolvedValue(
        okJson({
          near_earth_objects: {
            "2026-12-17": [
              { name: "no id", close_approach_data: [{ close_approach_date: "2026-12-17" }] },
              { id: "9", close_approach_data: [] },
              { id: "10", close_approach_data: [{ close_approach_date: "2026-12-17" }] },
            ],
          },
        })
      );

      const body = await (await asteroidsGET(req("/api/nasa/asteroids?start=2026-12-17"))).json();

      expect(body.items).toEqual([
        { id: "10", name: "10", date: "2026-12-17", time: "", diameterMinM: 0, diameterMaxM: 0, missKm: 0, missLunar: 0, velocityKmh: 0, hazardous: false },
      ]);
    });

    it.each([
      ["missing start", ""],
      ["empty start", "?start="],
      ["bad format", "?start=2026-12-1"],
      ["impossible date", "?start=2026-02-30"],
      ["month 13", "?start=2026-13-01"],
      ["timestamp", "?start=2026-12-17T00:00:00Z"],
      ["injected param", "?start=2026-12-17%26api_key%3Dx"],
      ["before 1900", "?start=1899-12-31"],
      ["after 2199", "?start=2200-01-01"],
      ["script", "?start=%3Cscript%3E"],
    ])("returns 400 for %s without calling NASA", async (_case, query) => {
      const res = await asteroidsGET(req(`/api/nasa/asteroids${query}`));

      expect(res.status).toBe(400);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it.each([
      [400, 502],
      [429, 429],
      [500, 502],
    ])("maps upstream %i to %i without leaking the key", async (upstream, expected) => {
      fetchSpy.mockResolvedValue(new Response(`error ${NASA_KEY}`, { status: upstream }));

      const res = await asteroidsGET(req("/api/nasa/asteroids?start=2026-12-17"));

      expect(res.status).toBe(expected);
      expect(await res.text()).not.toContain(NASA_KEY);
    });

    it("falls back to DEMO_KEY when NASA_API_KEY is not set", async () => {
      vi.stubEnv("NASA_API_KEY", undefined);
      fetchSpy.mockResolvedValue(okJson({}));

      await asteroidsGET(req("/api/nasa/asteroids?start=2026-12-17"));

      expect(upstreamUrl().searchParams.get("api_key")).toBe("DEMO_KEY");
    });
  });

  describe("/api/nasa/asteroids/[id]", () => {
    const approach = (date: string, epoch: number, body = "Earth") => ({
      close_approach_date: date,
      epoch_date_close_approach: epoch,
      orbiting_body: body,
      miss_distance: { lunar: "12.5" },
      relative_velocity: { kilometers_per_hour: "50000.7" },
    });

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-17T00:00:00Z"));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("proxies a numeric asteroid id with the server key and 1 day cache", async () => {
      fetchSpy.mockResolvedValue(okJson({}));

      await callAsteroid("2000433");

      const url = upstreamUrl();
      expect(url.origin + url.pathname).toBe("https://api.nasa.gov/neo/rest/v1/neo/2000433");
      expect(url.searchParams.get("api_key")).toBe(NASA_KEY);
      expect(upstreamInit().next).toEqual({ revalidate: 86400 });
    });

    it("returns the orbit data and only the next 3 future approaches to Earth", async () => {
      const now = Date.parse("2026-12-17T00:00:00Z");
      fetchSpy.mockResolvedValue(
        okJson({
          name: "433 Eros (A898 PA)",
          nasa_jpl_url: "https://evil.example.com/phish",
          absolute_magnitude_h: 10.39,
          is_potentially_hazardous_asteroid: true,
          estimated_diameter: { meters: { estimated_diameter_min: 22006.4, estimated_diameter_max: 49208.0 } },
          links: { self: `http://api.nasa.gov/neo/rest/v1/neo/2000433?api_key=${NASA_KEY}` },
          orbital_data: {
            orbital_period: "642.97",
            first_observation_date: "1893-10-29",
            last_observation_date: "2021-05-13",
            orbit_class: { orbit_class_type: "AMO", orbit_class_description: "Near-Earth asteroid orbits" },
          },
          close_approach_data: [
            approach("1900-12-27", now - 1),
            approach("2031-01-01", now + 4000),
            approach("2027-01-01", now + 1000),
            approach("2028-06-01", now + 2000, "Mars"),
            approach("2029-01-01", now + 3000),
            approach("2035-01-01", now + 5000),
          ],
        })
      );

      const res = await callAsteroid("2000433");
      const text = await res.text();

      expect(text).not.toContain(NASA_KEY);
      expect(text).not.toContain("evil.example.com");
      expect(JSON.parse(text)).toEqual({
        id: "2000433",
        name: "433 Eros (A898 PA)",
        hazardous: true,
        diameterMinM: 22006.4,
        diameterMaxM: 49208.0,
        absoluteMagnitude: 10.39,
        orbitClass: "AMO",
        orbitDescription: "Near-Earth asteroid orbits",
        orbitalPeriodDays: 642.97,
        firstObservation: "1893-10-29",
        lastObservation: "2021-05-13",
        nextApproaches: [
          { date: "2027-01-01", missLunar: 12.5, velocityKmh: 50000.7 },
          { date: "2029-01-01", missLunar: 12.5, velocityKmh: 50000.7 },
          { date: "2031-01-01", missLunar: 12.5, velocityKmh: 50000.7 },
        ],
        jplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2000433",
      });
    });

    it("uses safe defaults when NASA omits fields", async () => {
      fetchSpy.mockResolvedValue(okJson({ orbital_data: { orbital_period: "not a number" } }));

      const body = await (await callAsteroid("42")).json();

      expect(body).toMatchObject({
        id: "42",
        name: "42",
        hazardous: false,
        diameterMinM: 0,
        absoluteMagnitude: null,
        orbitClass: "",
        orbitalPeriodDays: null,
        firstObservation: "",
        nextApproaches: [],
      });
    });

    it("keeps a 404 from NASA as 404", async () => {
      fetchSpy.mockResolvedValue(new Response("not found", { status: 404 }));

      expect((await callAsteroid("999")).status).toBe(404);
    });

    it.each(["abc", "../admin", "..%2F..%2Fadmin", "1/../../x", "1234567890123", "", "https://evil.com"])(
      "returns 400 for id %j and never calls the API",
      async (id) => {
        const res = await callAsteroid(id);

        expect(res.status).toBe(400);
        expect(fetchSpy).not.toHaveBeenCalled();
      }
    );
  });

  describe("/api/nasa/mars-photos (NASA Image Library)", () => {
    const nasaItem = (id: string, links: { href: string; rel: string }[], extra: object = {}) => ({
      data: [{ nasa_id: id, title: `Title ${id}`, date_created: "2021-02-22T00:00:00Z", description: `Desc ${id}`, ...extra }],
      links,
    });
    const asset = (id: string, size: string) => `https://images-assets.nasa.gov/image/${id}/${id}~${size}.jpg`;
    const nasaBody = (items: unknown[], total = items.length) => ({ collection: { metadata: { total_hits: total }, items } });

    it("searches the JPL Mars archive for the rover, without any API key", async () => {
      fetchSpy.mockResolvedValue(okJson(nasaBody([])));

      const res = await marsPhotosGET(req("/api/nasa/mars-photos?rover=curiosity"));

      expect(res.status).toBe(200);
      const url = upstreamUrl();
      expect(url.origin + url.pathname).toBe("https://images-api.nasa.gov/search");
      expect(Object.fromEntries(url.searchParams)).toEqual({
        q: "curiosity rover",
        media_type: "image",
        center: "JPL",
        keywords: "Mars",
        page: "1",
        page_size: "12",
      });
      expect(String(fetchSpy.mock.calls[0][0])).not.toContain(NASA_KEY);
      expect(upstreamInit().next).toEqual({ revalidate: 3600 });
    });

    it("adds the trimmed search text and the page", async () => {
      fetchSpy.mockResolvedValue(okJson(nasaBody([])));

      await marsPhotosGET(req("/api/nasa/mars-photos?rover=perseverance&page=3&q=%20%20cráter%20jezero%20"));

      expect(upstreamUrl().searchParams.get("q")).toBe("perseverance rover cráter jezero");
      expect(upstreamUrl().searchParams.get("page")).toBe("3");
    });

    it("returns only the fields the UI needs", async () => {
      fetchSpy.mockResolvedValue(
        okJson(
          nasaBody(
            [
              nasaItem(
                "PIA1",
                [
                  { href: asset("PIA1", "thumb"), rel: "preview" },
                  { href: asset("PIA1", "small"), rel: "alternate" },
                  { href: asset("PIA1", "orig"), rel: "canonical" },
                ],
                { keywords: ["Mars"], secondary_creator: "NASA/JPL-Caltech", center: "JPL" }
              ),
            ],
            571
          )
        )
      );

      const res = await marsPhotosGET(req("/api/nasa/mars-photos?rover=perseverance"));

      expect(await res.json()).toEqual({
        total: 571,
        items: [
          {
            id: "PIA1",
            title: "Title PIA1",
            date: "2021-02-22",
            description: "Desc PIA1",
            thumbnail: asset("PIA1", "thumb"),
            image: asset("PIA1", "small"),
          },
        ],
      });
    });

    it("drops items without a NASA thumbnail and falls back to the thumbnail for the large image", async () => {
      fetchSpy.mockResolvedValue(
        okJson(
          nasaBody([
            nasaItem("NO_PREVIEW", [{ href: asset("NO_PREVIEW", "small"), rel: "alternate" }]),
            nasaItem("EVIL_HOST", [{ href: "https://evil.example.com/x~thumb.jpg", rel: "preview" }]),
            nasaItem("HTTP", [{ href: "http://images-assets.nasa.gov/image/HTTP/HTTP~thumb.jpg", rel: "preview" }]),
            nasaItem("JS", [{ href: "javascript:alert(1)", rel: "preview" }]),
            nasaItem("BROKEN", [{ href: "not a url", rel: "preview" }]),
            { links: [{ href: asset("NO_DATA", "thumb"), rel: "preview" }] },
            nasaItem("OK", [
              { href: asset("OK", "thumb"), rel: "preview" },
              { href: "https://evil.example.com/big.jpg", rel: "alternate" },
            ]),
          ])
        )
      );

      const body = await (await marsPhotosGET(req("/api/nasa/mars-photos?rover=spirit"))).json();

      expect(body.items).toHaveLength(1);
      expect(body.items[0]).toMatchObject({ id: "OK", image: asset("OK", "thumb") });
    });

    it("uses defaults when optional fields are missing", async () => {
      fetchSpy.mockResolvedValue(
        okJson({ collection: { items: [{ data: [{ nasa_id: "PIA2" }], links: [{ href: asset("PIA2", "thumb"), rel: "preview" }] }] } })
      );

      const body = await (await marsPhotosGET(req("/api/nasa/mars-photos?rover=opportunity"))).json();

      expect(body).toEqual({
        total: 0,
        items: [{ id: "PIA2", title: "PIA2", date: "", description: "", thumbnail: asset("PIA2", "thumb"), image: asset("PIA2", "thumb") }],
      });
    });

    it("returns an empty list when the upstream body has no collection", async () => {
      fetchSpy.mockResolvedValue(okJson({}));

      const body = await (await marsPhotosGET(req("/api/nasa/mars-photos?rover=curiosity&page=100"))).json();

      expect(body).toEqual({ total: 0, items: [] });
    });

    it.each([
      ["unknown rover", "?rover=zhurong"],
      ["path in rover", "?rover=../../search"],
      ["uppercase rover", "?rover=Curiosity"],
      ["missing rover", ""],
      ["page 0", "?rover=curiosity&page=0"],
      ["page over the limit", "?rover=curiosity&page=101"],
      ["decimal page", "?rover=curiosity&page=1.5"],
      ["text page", "?rover=curiosity&page=abc"],
      ["search too long", `?rover=curiosity&q=${"a".repeat(51)}`],
      ["script in search", "?rover=curiosity&q=%3Cscript%3Ealert(1)%3C%2Fscript%3E"],
      ["param injection in search", "?rover=curiosity&q=x%26center%3DGSFC"],
      ["quotes in search", "?rover=curiosity&q=%22crater%22"],
      ["path in search", "?rover=curiosity&q=..%2F..%2Fetc"],
    ])("returns 400 for %s without calling NASA", async (_case, query) => {
      const res = await marsPhotosGET(req(`/api/nasa/mars-photos${query}`));

      expect(res.status).toBe(400);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it.each([
      [429, 429],
      [400, 502],
      [500, 502],
      [503, 502],
    ])("maps upstream %i to %i without leaking the upstream body", async (upstream, expected) => {
      fetchSpy.mockResolvedValue(new Response("internal details https://images-api.nasa.gov/search?q=x", { status: upstream }));

      const res = await marsPhotosGET(req("/api/nasa/mars-photos?rover=curiosity"));

      expect(res.status).toBe(expected);
      expect(JSON.stringify(await res.json())).not.toContain("internal details");
    });

    it.each([
      ["network error", () => fetchSpy.mockRejectedValue(new TypeError("fetch failed"))],
      ["invalid JSON", () => fetchSpy.mockResolvedValue(new Response("<html>", { status: 200 }))],
    ])("returns 502 on %s", async (_case, setup) => {
      setup();

      const res = await marsPhotosGET(req("/api/nasa/mars-photos?rover=curiosity"));

      expect(res.status).toBe(502);
      expect(await res.json()).toEqual({ error: "Upstream unavailable" });
    });
  });
});
