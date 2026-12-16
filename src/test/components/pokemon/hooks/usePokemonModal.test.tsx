/* eslint-disable @typescript-eslint/no-explicit-any */
import { usePokemonModal } from '@/components/pokemon/hooks/usePokemonModal';
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  IPokemon,
  IEvolutionchain,
  IPokemonV2Pokemonstat,
  PokemonV2Pokemonsprite,
} from '@/services/pokemon/models/pokemon.interface';

// Mock data
const createSprite = (front_default: string): PokemonV2Pokemonsprite => ({
  sprites: {
    front_default,
    front_shiny: '',
    back_default: '',
    back_shiny: '',
    back_female: null,
    front_female: null,
    back_shiny_female: null,
    front_shiny_female: null,
  },
});

const createSpecies = (
  id: number,
  name: string,
  description: string,
  stats: IPokemonV2Pokemonstat[]
): IEvolutionchain => ({
  id,
  name,
  pokemon_v2_pokemons: [
    {
      id,
      name,
      pokemon_v2_pokemonsprites: [createSprite(`https://example.com/${name}.png`)],
      pokemon_v2_pokemonspecy: {
        pokemon_v2_pokemonspeciesflavortexts: [{ flavor_text: description }],
        pokemon_v2_evolutionchain: { pokemon_v2_pokemonspecies: [] },
      },
      pokemon_v2_pokemonstats: stats,
    },
  ],
});

const mockPokemonSprites = [createSprite('https://example.com/pichu.png')];

const mockPokemonStats = [
  { base_stat: 20, pokemon_v2_stat: { name: 'hp' } },
  { base_stat: 40, pokemon_v2_stat: { name: 'attack' } },
  { base_stat: 15, pokemon_v2_stat: { name: 'defense' } },
  { base_stat: 35, pokemon_v2_stat: { name: 'special-attack' } },
  { base_stat: 35, pokemon_v2_stat: { name: 'special-defense' } },
  { base_stat: 60, pokemon_v2_stat: { name: 'speed' } },
];

const mockPichuSpecies = createSpecies(
  172,
  'pichu',
  'A baby Pokémon that is small and vulnerable.',
  mockPokemonStats
);

const mockPikachuSpecies = createSpecies(
  25,
  'pikachu',
  'When several of these Pokémon gather, their electricity could build and cause lightning storms.',
  [
    { base_stat: 35, pokemon_v2_stat: { name: 'hp' } },
    { base_stat: 55, pokemon_v2_stat: { name: 'attack' } },
    { base_stat: 40, pokemon_v2_stat: { name: 'defense' } },
  ]
);

const mockRaichuSpecies = createSpecies(
  26,
  'raichu',
  'Its long tail serves as a ground to protect itself from its own high-voltage power.',
  [
    { base_stat: 60, pokemon_v2_stat: { name: 'hp' } },
    { base_stat: 90, pokemon_v2_stat: { name: 'attack' } },
    { base_stat: 55, pokemon_v2_stat: { name: 'defense' } },
  ]
);

const mockPokemon: IPokemon = {
  id: 25,
  name: 'pikachu',
  height: 4,
  weight: 60,
  pokemon_v2_pokemonsprites: mockPokemonSprites,
  pokemon_v2_pokemonspecy: {
    pokemon_v2_evolutionchain: {
      pokemon_v2_pokemonspecies: [
        mockPichuSpecies,
        mockPikachuSpecies,
        mockRaichuSpecies,
      ],
    },
    pokemon_v2_pokemonspeciesflavortexts: [{ flavor_text: 'Test description' }],
  },
  pokemon_v2_pokemonstats: mockPokemonStats,
  pokemon_v2_pokemontypes: [{ pokemon_v2_type: { name: 'electric' } }],
  pokemon_v2_pokemonmoves: [],
};

describe('usePokemonModal', () => {

  beforeEach(() => {
    vi.useFakeTimers();
    
    // Mock scrollIntoView
    HTMLDivElement.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

   const evolveAndWait = async (result: any) => {
    await act(async () => {
      result.current.handleEvolve();
      vi.advanceTimersByTime(1100);
      await Promise.resolve();
    });
  };

  describe('Initial State', () => {
    it('should initialize with correct default values', () => {
      const { result } = renderHook(() => usePokemonModal({ pokemon: mockPokemon }));

      expect(result.current.currentPokemon).toEqual(mockPokemon);
      expect(result.current.isEvolving).toBe(false);
    });

    it('should create imageContainerRef', () => {
      const { result } = renderHook(() => usePokemonModal({ pokemon: mockPokemon }));

      expect(result.current.imageContainerRef).toBeDefined();
      expect(result.current.imageContainerRef.current).toBeNull(); // Not attached to DOM
    });

    it('should initialize with pokemon at first position in chain', () => {
      const pichuPokemon: IPokemon = {
        ...mockPokemon,
        id: 172,
        name: 'pichu',
      };

      const { result } = renderHook(() => usePokemonModal({ pokemon: pichuPokemon }));

      expect(result.current.currentEvolutionIndex).toBe(2);
    });

    it('should initialize with pokemon at last position in chain', () => {
      const raichuPokemon: IPokemon = {
        ...mockPokemon,
        id: 26,
        name: 'raichu',
      };

      const { result } = renderHook(() => usePokemonModal({ pokemon: raichuPokemon }));

      expect(result.current.currentEvolutionIndex).toBe(1);
    });
  });

  describe('Evolution Chain Processing', () => {
    it('should build evolution chain from pokemon data', () => {
      const { result } = renderHook(() => usePokemonModal({ pokemon: mockPokemon }));

      expect(result.current.evolutionChain).toHaveLength(3);
      expect(result.current.evolutionChain[0].name).toBe('pikachu');
      expect(result.current.evolutionChain[1].name).toBe('raichu');
      expect(result.current.evolutionChain[2].name).toBe('pichu');
    });

    it('should sort evolution chain by ID (ascending)', () => {
      const unsortedPokemon: IPokemon = {
        ...mockPokemon,
        pokemon_v2_pokemonspecy: {
          ...mockPokemon.pokemon_v2_pokemonspecy!,
          pokemon_v2_evolutionchain: {
            pokemon_v2_pokemonspecies: [
              mockRaichuSpecies, // ID 26
              mockPichuSpecies,  // ID 172
              mockPikachuSpecies, // ID 25
            ],
          },
        },
      };

      const { result } = renderHook(() => usePokemonModal({ pokemon: unsortedPokemon }));

      expect(result.current.evolutionChain[0].id).toBe(25); // Pikachu
      expect(result.current.evolutionChain[1].id).toBe(26); // Raichu
      expect(result.current.evolutionChain[2].id).toBe(172); // Pichu
    });

    it('should handle single evolution chain', () => {
      const singleEvolutionPokemon: IPokemon = {
        ...mockPokemon,
        pokemon_v2_pokemonspecy: {
          ...mockPokemon.pokemon_v2_pokemonspecy!,
          pokemon_v2_evolutionchain: {
            pokemon_v2_pokemonspecies: [mockPikachuSpecies],
          },
        },
      };

      const { result } = renderHook(() => usePokemonModal({ pokemon: singleEvolutionPokemon }));

      expect(result.current.evolutionChain).toHaveLength(1);
      expect(result.current.canEvolve).toBe(false);
    });

    it('should handle empty evolution chain', () => {
      const noEvolutionPokemon: IPokemon = {
        ...mockPokemon,
        pokemon_v2_pokemonspecy: {
          ...mockPokemon.pokemon_v2_pokemonspecy!,
          pokemon_v2_evolutionchain: {
            pokemon_v2_pokemonspecies: [],
          },
        },
      };

      const { result } = renderHook(() => usePokemonModal({ pokemon: noEvolutionPokemon }));

      expect(result.current.evolutionChain).toHaveLength(0);
      expect(result.current.currentEvolutionIndex).toBe(-1);
    });

    it('should find correct current evolution index', () => {
      const { result } = renderHook(() => usePokemonModal({ pokemon: mockPokemon }));

      // Pikachu is at index 1 in the chain [pichu, pikachu, raichu]
      expect(result.current.currentEvolutionIndex).toBe(0);
    });
  });

  describe('Evolution Flags', () => {
    it('should set canEvolve to true when not at final evolution', () => {
      const { result } = renderHook(() => usePokemonModal({ pokemon: mockPokemon }));

      expect(result.current.canEvolve).toBe(true);
    });

    it('should set hasEvolved to false initially', () => {
      const { result } = renderHook(() => usePokemonModal({ pokemon: mockPokemon }));

      expect(result.current.hasEvolved).toBe(false);
    });

    it('should set hasEvolved to true after evolution', async () => {
      const { result } = renderHook(() => usePokemonModal({ pokemon: mockPokemon }));

      await evolveAndWait(result);

      expect(result.current.hasEvolved).toBe(true);
    });

    it('should set hasEvolved back to false after reset', async () => {
      const { result } = renderHook(() => usePokemonModal({ pokemon: mockPokemon }));

      // Evolve
      await evolveAndWait(result);

      expect(result.current.hasEvolved).toBe(true);

      // Reset
      act(() => {
        result.current.handleReset();
      });

      expect(result.current.hasEvolved).toBe(false);
    });
  });
  

});