'use client';

import dynamic from 'next/dynamic';
import { useMaintenance } from './hooks/useMaintenance';

const ModuleInMaintenance = dynamic(() => import('./ModuleInMaintenance'), {
  loading: () => <div>Cargando...</div>,
});

interface MaintenanceGateProps {
  readonly moduleName: string;
  /** Algunos módulos también se bloquean si falla la consulta de estado. */
  readonly blockOnError?: boolean;
  readonly children: React.ReactNode;
}

/**
 * Muestra el contenido del módulo, o el aviso de mantenimiento si el backend
 * (fetch inicial o socket) indica que está bloqueado.
 */
export function MaintenanceGate({ moduleName, blockOnError = false, children }: MaintenanceGateProps) {
  const { isInMaintenance, isError } = useMaintenance();

  if (isInMaintenance || (blockOnError && isError)) {
    return <ModuleInMaintenance moduleName={moduleName} />;
  }

  return <>{children}</>;
}
