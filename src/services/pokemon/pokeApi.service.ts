import { IPokemon } from "./models/pokemon.interface";

// PokeAPI GraphQL v1beta2: pública (sin API key), límite de 100 llamadas por hora por IP.
export const POKEAPI_GRAPHQL_URL = "https://graphql.pokeapi.co/v1beta2";

export class PokeApiRateLimitError extends Error {
  constructor() {
    super("Se alcanzó el límite de consultas a PokeAPI. Intenta de nuevo más tarde.");
    this.name = "PokeApiRateLimitError";
  }
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: { message: string }[];
}

export interface FetchPokemonListResponse {
  pokemon: IPokemon[];
  pokemon_aggregate: {
    aggregate: { count: number };
  };
}

export async function fetchPokemonList(
  query: string,
  variables: Record<string, unknown>
): Promise<FetchPokemonListResponse> {
  const response = await fetch(POKEAPI_GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });

  if (response.status === 429) {
    throw new PokeApiRateLimitError();
  }

  if (!response.ok) {
    throw new Error(`PokeAPI respondió ${response.status}`);
  }

  // GraphQL devuelve los errores con HTTP 200 dentro de `errors`
  const body = (await response.json()) as GraphQLResponse<FetchPokemonListResponse>;

  if (body.errors?.length) {
    throw new Error(body.errors[0].message);
  }

  if (!body.data) {
    throw new Error("No data returned from GraphQL");
  }

  return body.data;
}
