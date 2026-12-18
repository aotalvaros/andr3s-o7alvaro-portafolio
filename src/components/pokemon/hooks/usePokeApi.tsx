import { fetchPokemonList, PokeApiRateLimitError } from "@/services/pokemon/pokeApi.service";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { SEARCH_POKEMONS_PAGINATED } from "../constants/graphQLQueryPokemon";
import { IPokemon } from "@/services/pokemon/models/pokemon.interface";
import { useDebounce } from "@/hooks/useDebounce";

// La búsqueda espera a que el usuario deje de escribir: PokeAPI permite 100 llamadas por hora por IP.
export const SEARCH_DEBOUNCE_MS = 400;

export function usePokeApi(limit: number) {
  const [page, setPage] = useState(1);
  const [selectedPokemon, setSelectedPokemon] = useState<IPokemon | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm.trim(), SEARCH_DEBOUNCE_MS);

  const offset = (page - 1) * limit;

  const variables = {
    name: `%${debouncedSearch}%`,
    limit,
    offset,
  };

  const pokeQuery = useQuery({
    queryKey: ["paginatedSearchByName", debouncedSearch, page, limit],
    queryFn: () => fetchPokemonList(SEARCH_POKEMONS_PAGINATED, variables),
    staleTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
    retry: (failureCount, error) => !(error instanceof PokeApiRateLimitError) && failureCount < 1,
  });

  const totalCount = pokeQuery.data?.pokemon_aggregate?.aggregate?.count || 0
  const totalPages = Math.ceil(totalCount / limit)

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSearchChange = (term: string) => {
    setSearchTerm(term)
    setPage(1)
  }

  return {
    ...pokeQuery,
    totalCount,
    page,
    totalPages,
    selectedPokemon,

    handlePageChange,
    setSelectedPokemon,
    handleSearchChange
  };
}
