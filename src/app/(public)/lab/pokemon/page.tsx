import { MaintenanceGate } from '@/components/maintenance/MaintenanceGate';
import { PokemonList } from '@/components/pokemon/components/PokemonList';

export default function PokemonPage() {
    return (
        <MaintenanceGate moduleName="Pokemon">
            <main className="py-24 px-4 mx-2 md:mx-8">
                <PokemonList/>
            </main>
        </MaintenanceGate>
    )
}
