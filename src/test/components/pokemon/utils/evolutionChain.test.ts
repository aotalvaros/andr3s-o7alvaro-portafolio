import { sortEvolutionChain } from '@/components/pokemon/utils/evolutionChain';
import { IEvolutionchain } from '@/services/pokemon/models/pokemon.interface';
import { describe, expect, it } from 'vitest';

const species = (id: number, name: string, evolves_from_species_id: number | null = null): IEvolutionchain => ({
  id,
  name,
  evolves_from_species_id,
  pokemons: [],
});

const names = (chain: IEvolutionchain[]) => chain.map((s) => s.name);

describe('sortEvolutionChain', () => {
  it('orders by real evolution stage, not by id (pichu #172 goes first)', () => {
    // Orden en el que lo devuelve la API
    const chain = [species(172, 'pichu'), species(25, 'pikachu', 172), species(26, 'raichu', 25)];

    expect(names(sortEvolutionChain(chain))).toEqual(['pichu', 'pikachu', 'raichu']);
  });

  it('works regardless of the input order', () => {
    const chain = [species(26, 'raichu', 25), species(25, 'pikachu', 172), species(172, 'pichu')];

    expect(names(sortEvolutionChain(chain))).toEqual(['pichu', 'pikachu', 'raichu']);
  });

  it('puts the base first and then its branches by id (eevee)', () => {
    const chain = [
      species(700, 'sylveon', 133),
      species(134, 'vaporeon', 133),
      species(133, 'eevee'),
      species(196, 'espeon', 133),
    ];

    expect(names(sortEvolutionChain(chain))).toEqual(['eevee', 'vaporeon', 'espeon', 'sylveon']);
  });

  it('handles a chain without evolutions', () => {
    expect(names(sortEvolutionChain([species(128, 'tauros')]))).toEqual(['tauros']);
  });

  it('returns an empty list for an empty chain', () => {
    expect(sortEvolutionChain([])).toEqual([]);
  });

  it('falls back to id order when evolves_from_species_id is missing', () => {
    const chain = [
      { id: 3, name: 'venusaur', pokemons: [] },
      { id: 1, name: 'bulbasaur', pokemons: [] },
      { id: 2, name: 'ivysaur', pokemons: [] },
    ];

    expect(names(sortEvolutionChain(chain))).toEqual(['bulbasaur', 'ivysaur', 'venusaur']);
  });

  it('does not loop forever if the data had a cycle', () => {
    const chain = [species(1, 'a', 2), species(2, 'b', 1)];

    expect(names(sortEvolutionChain(chain))).toHaveLength(2);
  });

  it('does not mutate the received array', () => {
    const chain = [species(26, 'raichu', 25), species(172, 'pichu'), species(25, 'pikachu', 172)];
    const copy = [...chain];

    sortEvolutionChain(chain);

    expect(chain).toEqual(copy);
  });
});
