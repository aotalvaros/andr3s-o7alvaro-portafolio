import { IEvolutionchain } from "@/services/pokemon/models/pokemon.interface";

export function sortEvolutionChain(species: IEvolutionchain[]): IEvolutionchain[] {
  const byId = new Map(species.map((s) => [s.id, s]));

  const stageOf = (s: IEvolutionchain): number => {
    let stage = 0;
    let current = s;
    // El tope evita un bucle infinito si los datos tuvieran un ciclo
    while (current.evolves_from_species_id != null && byId.has(current.evolves_from_species_id) && stage < species.length) {
      current = byId.get(current.evolves_from_species_id)!;
      stage++;
    }
    return stage;
  };

  return [...species].sort((a, b) => stageOf(a) - stageOf(b) || a.id - b.id);
}
