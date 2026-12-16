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

    it("removes the key from links inside a successful response (NASA NEO pagination)", async () => {
      fetchSpy.mockResolvedValue(
        okJson({
          links: {
            next: `http://api.nasa.gov/neo/rest/v1/neo/browse?page=1&size=20&api_key=${NASA_KEY}`,
            self: `http://api.nasa.gov/neo/rest/v1/neo/browse?api_key=${NASA_KEY}&page=0`,
          },
          near_earth_objects: [{ id: "2000433", name: "433 Eros" }],
        })
      );

      const res = await asteroidsGET(req("/api/nasa/asteroids"));
      const text = await res.text();

      expect(res.status).toBe(200);
      expect(text).not.toContain(NASA_KEY);
      const body = JSON.parse(text);
      expect(body.links.next).toBe("http://api.nasa.gov/neo/rest/v1/neo/browse?page=1&size=20&api_key=REDACTED");
      expect(body.links.self).toBe("http://api.nasa.gov/neo/rest/v1/neo/browse?api_key=REDACTED&page=0");
      expect(body.near_earth_objects).toEqual([{ id: "2000433", name: "433 Eros" }]);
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

      const res = await asteroidsGET(req("/api/nasa/asteroids"));
      const text = await res.text();

      expect(res.status).toBe(502);
      expect(text).not.toContain(NASA_KEY);
    });
  });

  describe("/api/nasa/asteroids", () => {
    it("proxies the browse endpoint with page 0 by default", async () => {
      const res = await asteroidsGET(req("/api/nasa/asteroids"));

      expect(res.status).toBe(200);
      const url = upstreamUrl();
      expect(url.origin + url.pathname).toBe("https://api.nasa.gov/neo/rest/v1/neo/browse");
      expect(Object.fromEntries(url.searchParams)).toEqual({ page: "0", api_key: NASA_KEY });
      expect(upstreamInit().next).toEqual({ revalidate: 3600 });
    });

    it("forwards a valid page and ignores a client api_key", async () => {
      await asteroidsGET(req("/api/nasa/asteroids?page=3&api_key=attacker"));

      expect(Object.fromEntries(upstreamUrl().searchParams)).toEqual({ page: "3", api_key: NASA_KEY });
    });

    it.each(["-1", "1.5", "abc", "10001", ""])("returns 400 for page %j", async (page) => {
      const res = await asteroidsGET(req(`/api/nasa/asteroids?page=${page}`));

      expect(res.status).toBe(400);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("falls back to DEMO_KEY when NASA_API_KEY is not set", async () => {
      vi.stubEnv("NASA_API_KEY", undefined);

      await asteroidsGET(req("/api/nasa/asteroids"));

      expect(upstreamUrl().searchParams.get("api_key")).toBe("DEMO_KEY");
    });
  });

  describe("/api/nasa/asteroids/[id]", () => {
    it("proxies a numeric asteroid id", async () => {
      await callAsteroid("2000433");

      const url = upstreamUrl();
      expect(url.origin + url.pathname).toBe("https://api.nasa.gov/neo/rest/v1/neo/2000433");
      expect(url.searchParams.get("api_key")).toBe(NASA_KEY);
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

  describe("/api/nasa/mars-photos", () => {
    it("proxies a valid sol request with page 1 by default", async () => {
      await marsPhotosGET(req("/api/nasa/mars-photos?rover=curiosity&sol=1000"));

      const url = upstreamUrl();
      expect(url.origin + url.pathname).toBe("https://api.nasa.gov/mars-photos/api/v1/rovers/curiosity/photos");
      expect(Object.fromEntries(url.searchParams)).toEqual({ page: "1", sol: "1000", api_key: NASA_KEY });
    });

    it("accepts earth_date and normalizes the camera name", async () => {
      await marsPhotosGET(req("/api/nasa/mars-photos?rover=spirit&earth_date=2005-03-01&camera=navcam&page=2"));

      expect(Object.fromEntries(upstreamUrl().searchParams)).toEqual({
        page: "2",
        earth_date: "2005-03-01",
        camera: "NAVCAM",
        api_key: NASA_KEY,
      });
    });

    it.each([
      ["unknown rover", "?rover=perseverance&sol=1"],
      ["path in rover", "?rover=../../neo&sol=1"],
      ["missing rover", "?sol=1"],
      ["no sol or earth_date", "?rover=curiosity"],
      ["negative sol", "?rover=curiosity&sol=-1"],
      ["decimal sol", "?rover=curiosity&sol=1.5"],
      ["bad earth_date", "?rover=curiosity&earth_date=2015-5-30"],
      ["injected earth_date", "?rover=curiosity&earth_date=2015-05-30%26api_key=x"],
      ["camera of another rover", "?rover=spirit&sol=1&camera=MAST"],
      ["invalid page", "?rover=curiosity&sol=1&page=0"],
    ])("returns 400 for %s", async (_case, query) => {
      const res = await marsPhotosGET(req(`/api/nasa/mars-photos${query}`));

      expect(res.status).toBe(400);
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });
});
