import { MaintenanceGate } from '@/components/maintenance/MaintenanceGate';
import { AsteroidList } from '@/components/nasa/AsteroidList';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Asteroides cercanos a la Tierra',
  description: 'Explorador de asteroides cercanos a la Tierra con datos reales de la API NeoWs de la NASA.',
  path: '/lab/asteroids',
});

export default function LaboratorioPage() {
  return (
    <MaintenanceGate moduleName="asteoids" blockOnError>
      <main>
        <AsteroidList />
      </main>
    </MaintenanceGate>
  );
}
