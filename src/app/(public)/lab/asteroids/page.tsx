import { MaintenanceGate } from '@/components/maintenance/MaintenanceGate';
import { AsteroidRadar } from '@/components/nasa/asteroids/AsteroidRadar';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Asteroides cercanos a la Tierra',
  description: 'Radar semanal de los asteroides que pasan cerca de la Tierra: distancia, tamaño, velocidad y peligrosidad, con datos reales de la API NeoWs de la NASA.',
  path: '/lab/asteroids',
});

export default function LaboratorioPage() {
  return (
    <MaintenanceGate moduleName="asteoids" blockOnError>
      <main>
        <AsteroidRadar />
      </main>
    </MaintenanceGate>
  );
}
