export const SEARCH_POKEMONS_PAGINATED = `
  query SearchPokemonsPaginated($name: String!, $limit: Int!, $offset: Int!) {
    pokemon(
      where: { name: { _ilike: $name } }
      limit: $limit
      offset: $offset
    ) {
      id
      name
      height
      weight
      pokemontypes {
        type {
          name
        }
      }
      pokemonsprites {
        sprites(path: "other.official-artwork.front_default")
      }
      pokemonstats {
        base_stat
        stat {
          name
        }
      }
      pokemonmoves(limit: 2) {
        move {
          name
        }
      }
      pokemonspecy {
        pokemonspeciesflavortexts(
          where: { language_id: { _eq: 7 } }
          limit: 4
        ) {
          flavor_text
        }
        evolutionchain {
          pokemonspecies {
            name
            id
            evolves_from_species_id
            pokemons(order_by: { id: asc }, limit: 1) {
              id
              name
              pokemonsprites {
                sprites(path: "other.official-artwork.front_default")
              }
              pokemonspecy {
                pokemonspeciesflavortexts(
                  where: { language_id: { _eq: 7 } }
                  limit: 4
                ) {
                  flavor_text
                }
              }
              pokemonstats {
                base_stat
                stat {
                  name
                }
              }
            }
          }
        }
      }
    }
    pokemon_aggregate(where: { name: { _ilike: $name } }) {
      aggregate {
        count
      }
    }
  }
`;