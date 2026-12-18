/* eslint-disable @typescript-eslint/no-explicit-any */
import { PokemonImage } from '@/components/pokemon/utils/PokemonImage';
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from 'vitest'
import { IPokemon } from '../../../../services/pokemon/models/pokemon.interface';

vi.mock('next/image', () => ({
  __esModule: true,
  default: (props: any) => {
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...props} alt={props.alt || ''} />;
  },
}));

const mockPokemon: IPokemon = {
  id: 25,
  name: 'pikachu',
  height: 4,
  weight: 60,
  pokemontypes: [
    { type: { name: 'electric' } }
  ],
  pokemonsprites: [
    {
      sprites: 'https://example.com/pikachu-artwork.png'
    }
  ],
  pokemonstats:[
    { 
      base_stat: 35, 
      stat: {
        name: 'hp'
      }
    },
    {
      base_stat: 55,
      stat: {
        name: 'attack'
      }
    }
  ]
} as IPokemon;

describe('PokemonImage Component', () => {

    it('should render the Pokemon image correctly', () => {
        render(<PokemonImage pokemon={mockPokemon} />);
        const imgElement = screen.getByRole('img');
        expect(imgElement).toBeInTheDocument();
        expect(imgElement).toHaveAttribute('src', 'https://example.com/pikachu-artwork.png');
        expect(imgElement).toHaveAttribute('alt', 'pikachu - Pokémon #25');
    });

    it('should display evolving spinner when isEvolving is true', () => {
        render(<PokemonImage pokemon={mockPokemon} isEvolving={true} />);
        const spinnerElement = screen.getByTestId('evolving-spinner');
        expect(spinnerElement).toBeInTheDocument();
    });

    it('should not display evolving spinner when isEvolving is false', () => {
        render(<PokemonImage pokemon={mockPokemon} isEvolving={false} />);
        const spinnerElement = screen.queryByTestId('evolving-spinner');
        expect(spinnerElement).not.toBeInTheDocument();
    });
})