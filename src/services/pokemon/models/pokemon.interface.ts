// Modelos de la respuesta de PokeAPI GraphQL v1beta2 (sin el prefijo `pokemon_v2_`).

export interface IPokemon {
  id:             number;
  name:           string;
  height:         number;
  weight:         number;
  pokemontypes:   IPokemonType[];
  pokemonsprites: IPokemonSprite[];
  pokemonmoves:   IPokemonMove[];
  pokemonspecy?:  IPokemonSpecy;
  pokemonstats?:  IPokemonStat[];
}

export interface PokemonType {
  name: string;
  color: string;
}

export interface IPokemonSpecy {
  pokemonspeciesflavortexts: IFlavorText[];
  evolutionchain: {
    pokemonspecies: IEvolutionchain[];
  };
}

export interface IEvolutionchain {
  name: string;
  id: number;
  // Especie de la que evoluciona (null en la base de la cadena)
  evolves_from_species_id?: number | null;
  pokemons: {
    id: number;
    name: string;
    pokemonsprites: IPokemonSprite[];
    pokemonspecy: IPokemonSpecy;
    pokemonstats: IPokemonStat[];
  }[];
}

export interface IFlavorText {
  flavor_text: string;
}

export interface PokemonStat {
  name: string;
  value: number;
  maxValue: number;
}

export interface PokemonDetailProps {
  id: number;
  name: string;
  image: string;
  types: PokemonType[];
  weight: number;
  height: number;
  moves: string[];
  description: string;
  stats: PokemonStat[];
  themeColor: string;
  onBack: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
}

export interface IPokemonSprite {
  sprites: string | null;
}

export interface IPokemonType {
  type: { name: string };
}

export interface IPokemonMove {
  move: { name: string };
}

export interface IPokemonStat {
  base_stat: number;
  stat: { name: string };
}
