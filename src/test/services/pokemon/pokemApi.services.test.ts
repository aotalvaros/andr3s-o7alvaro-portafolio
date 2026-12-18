import {
  fetchPokemonList,
  PokeApiRateLimitError,
  POKEAPI_GRAPHQL_URL,
} from '@/services/pokemon/pokeApi.service';
import { SEARCH_POKEMONS_PAGINATED } from '@/components/pokemon/constants/graphQLQueryPokemon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const QUERY = 'query Q($limit: Int!) { pokemon(limit: $limit) { id name } }';
const VARIABLES = { name: '%pika%', limit: 12, offset: 0 };

const okData = {
  pokemon: [{ id: 25, name: 'pikachu' }],
  pokemon_aggregate: { aggregate: { count: 1 } },
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

describe('pokeApi.service - fetchPokemonList', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('Request', () => {
    it('uses the PokeAPI GraphQL v1beta2 endpoint', () => {
      expect(POKEAPI_GRAPHQL_URL).toBe('https://graphql.pokeapi.co/v1beta2');
    });

    it('sends a POST with the query and variables as JSON', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ data: okData }));

      await fetchPokemonList(QUERY, VARIABLES);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe(POKEAPI_GRAPHQL_URL);
      expect(init.method).toBe('POST');
      expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
      expect(JSON.parse(init.body)).toEqual({ query: QUERY, variables: VARIABLES });
    });

    it('never sends the session token (Authorization) to the third-party API', async () => {
      localStorage.setItem('token', 'secret-session-token');
      document.cookie = 'token=secret-session-token';
      fetchMock.mockResolvedValue(jsonResponse({ data: okData }));

      await fetchPokemonList(QUERY, VARIABLES);

      const [, init] = fetchMock.mock.calls[0];
      expect(Object.keys(init.headers).map((h) => h.toLowerCase())).not.toContain('authorization');
      expect(JSON.stringify(init)).not.toContain('secret-session-token');
      expect(init.credentials).toBeUndefined();

      localStorage.removeItem('token');
      document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    });

    it('sends user input only as a GraphQL variable, never concatenated into the query', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ data: okData }));
      const malicious = "%' OR 1=1 --%";

      await fetchPokemonList(SEARCH_POKEMONS_PAGINATED, { ...VARIABLES, name: malicious });

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.query).toBe(SEARCH_POKEMONS_PAGINATED);
      expect(body.query).not.toContain(malicious);
      expect(body.variables.name).toBe(malicious);
    });
  });

  describe('Successful responses', () => {
    it('returns the data of the GraphQL response', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ data: okData }));

      await expect(fetchPokemonList(QUERY, VARIABLES)).resolves.toEqual(okData);
    });

    it('returns an empty list when there are no results', async () => {
      const empty = { pokemon: [], pokemon_aggregate: { aggregate: { count: 0 } } };
      fetchMock.mockResolvedValue(jsonResponse({ data: empty }));

      await expect(fetchPokemonList(QUERY, VARIABLES)).resolves.toEqual(empty);
    });

    it('accepts an empty errors array as success', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ data: okData, errors: [] }));

      await expect(fetchPokemonList(QUERY, VARIABLES)).resolves.toEqual(okData);
    });
  });

  describe('GraphQL errors (HTTP 200 with `errors`)', () => {
    it('throws the first GraphQL error message', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({
          data: null,
          errors: [
            { message: "field 'pokemon_v2_pokemon' not found in type: 'query_root'" },
            { message: 'second error' },
          ],
        })
      );

      await expect(fetchPokemonList(QUERY, VARIABLES)).rejects.toThrow(
        "field 'pokemon_v2_pokemon' not found in type: 'query_root'"
      );
    });

    it('prioritizes errors over partial data', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ data: okData, errors: [{ message: 'partial failure' }] }));

      await expect(fetchPokemonList(QUERY, VARIABLES)).rejects.toThrow('partial failure');
    });

    it.each([
      ['missing', {}],
      ['null', { data: null }],
    ])('throws when data is %s', async (_, body) => {
      fetchMock.mockResolvedValue(jsonResponse(body));

      await expect(fetchPokemonList(QUERY, VARIABLES)).rejects.toThrow('No data returned from GraphQL');
    });
  });

  describe('HTTP and network errors', () => {
    it('throws PokeApiRateLimitError on 429 (100 calls/hour limit)', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ error: 'Too Many Requests' }, 429));

      const promise = fetchPokemonList(QUERY, VARIABLES);
      await expect(promise).rejects.toBeInstanceOf(PokeApiRateLimitError);
      await expect(promise).rejects.toThrow('límite de consultas a PokeAPI');
    });

    it.each([500, 502, 503, 522, 401, 404])('throws with the status code on HTTP %i', async (status) => {
      fetchMock.mockResolvedValue(new Response('upstream error', { status }));

      await expect(fetchPokemonList(QUERY, VARIABLES)).rejects.toThrow(`PokeAPI respondió ${status}`);
    });

    it('propagates network failures', async () => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

      await expect(fetchPokemonList(QUERY, VARIABLES)).rejects.toThrow('Failed to fetch');
    });

    it('throws when the body is not valid JSON', async () => {
      fetchMock.mockResolvedValue(new Response('<html>gateway</html>', { status: 200 }));

      await expect(fetchPokemonList(QUERY, VARIABLES)).rejects.toThrow();
    });
  });
});

describe('SEARCH_POKEMONS_PAGINATED query (v1beta2 schema)', () => {
  it('does not use the retired v1beta `pokemon_v2_` prefix', () => {
    expect(SEARCH_POKEMONS_PAGINATED).not.toContain('pokemon_v2_');
  });

  it('requests list, total count and paginates by variables', () => {
    expect(SEARCH_POKEMONS_PAGINATED).toMatch(/\bpokemon\(\s*where: \{ name: \{ _ilike: \$name \} \}\s*limit: \$limit\s*offset: \$offset/);
    expect(SEARCH_POKEMONS_PAGINATED).toMatch(/pokemon_aggregate\(where: \{ name: \{ _ilike: \$name \} \}\)/);
  });

  it('requests only the official artwork URL from sprites (smaller response)', () => {
    const spriteSelections = SEARCH_POKEMONS_PAGINATED.match(/\bsprites[^\n]*/g) ?? [];
    expect(spriteSelections.length).toBeGreaterThan(0);
    spriteSelections.forEach((selection) => {
      expect(selection).toBe('sprites(path: "other.official-artwork.front_default")');
    });
  });

  it('requests the base form of each evolution deterministically', () => {
    expect(SEARCH_POKEMONS_PAGINATED).toContain('pokemons(order_by: { id: asc }, limit: 1)');
  });

  it('requests evolves_from_species_id to order the evolution chain', () => {
    expect(SEARCH_POKEMONS_PAGINATED).toMatch(/pokemonspecies \{\s*name\s*id\s*evolves_from_species_id/);
  });

  it('requests Spanish flavor texts (language_id 7)', () => {
    expect(SEARCH_POKEMONS_PAGINATED).toContain('language_id: { _eq: 7 }');
  });
});
