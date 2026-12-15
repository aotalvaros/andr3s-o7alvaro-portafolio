import { MaintenanceGate } from '@/components/maintenance/MaintenanceGate';
import { PokemonList } from '@/components/pokemon/components/PokemonList';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
    title: 'Pokédex',
    description: 'Pokédex interactiva con búsqueda, estadísticas y cadenas de evolución usando PokéAPI.',
    path: '/lab/pokemon',
});

export default function PokemonPage() {
    return (
        <MaintenanceGate moduleName="Pokemon">
            <main className="py-24 px-4 mx-2 md:mx-8">
                <PokemonList/>
            </main>
        </MaintenanceGate>
    )
}
