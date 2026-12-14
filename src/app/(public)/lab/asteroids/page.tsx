import { MaintenanceGate } from '@/components/maintenance/MaintenanceGate';
import { AsteroidList } from '@/components/nasa/AsteroidList';

export default function LaboratorioPage() {
  return (
    <MaintenanceGate moduleName="asteoids" blockOnError>
      <main>
        <AsteroidList />
      </main>
    </MaintenanceGate>
  );
}
