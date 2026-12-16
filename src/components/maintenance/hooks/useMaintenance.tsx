'use client'
import { paths } from '@/constants/path.constants';
import { SocketContext } from '@/context/SocketContext';
import { usePathname } from 'next/navigation';
import { useContext, useEffect, useState } from 'react';
import { useGetStatusMaintenance } from './useGetStatusMaintenance';
import { MaintenanceResponseStatus } from '@/services/maintenance/models/maintenaceResponseStatus.interface';
import { ModuleUpdateEvent } from '@/services/maintenance/models/moduleUpdateEvent.interface';
import { useLoadingStore } from '@/store/loadingStore';

type BlockedMap = Record<string, boolean>;

const toBlockedMap = (response?: MaintenanceResponseStatus): BlockedMap =>
  Object.fromEntries((response?.data ?? []).map((m) => [m.moduleName, m.isBlocked]));

export const useMaintenance = () => {
  const pathname = usePathname();
  const { socket } = useContext(SocketContext);
  const setLoading = useLoadingStore((state) => state.setLoading);

  const {
    data: maintenanceData,
    isLoading: isInitialLoading,
    isFetched,
    isError,
    error,
    refetch
  } = useGetStatusMaintenance();

  // Estado de bloqueo por módulo: se inicia con la respuesta REST y lo actualiza el socket
  const [blocked, setBlocked] = useState(() => toBlockedMap(maintenanceData));
  const [syncedData, setSyncedData] = useState(maintenanceData);
  if (maintenanceData !== syncedData) {
    setSyncedData(maintenanceData);
    if (maintenanceData) setBlocked(toBlockedMap(maintenanceData));
  }

  const isInMaintenance = maintenanceData?.status === 'error' || Boolean(blocked[paths(pathname)]);
  const isAplicationInMaintenance = Boolean(blocked['allAplications']);

  useEffect(() => {
    setLoading(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])

  useEffect(() => {
    if (!socket) return;

    // init-module-status envía isActive por módulo: está en mantenimiento cuando es false
    const handleInit = (status: Record<string, boolean>) => {
      setBlocked(Object.fromEntries(Object.entries(status).map(([name, isActive]) => [name, !isActive])));
    };

    const handleUpdate = (data: ModuleUpdateEvent) => {
      setBlocked((prev) => ({ ...prev, [data.moduleName]: data.isBlocked }));
      void refetch();
    };

    socket.on('init-module-status', handleInit);
    socket.on('update-module', handleUpdate);

    return () => {
      socket.off('init-module-status', handleInit);
      socket.off('update-module', handleUpdate);
    };
  }, [socket, refetch]);

 return {
    isInMaintenance,
    isAplicationInMaintenance,
    maintenanceData,
    isFetched, // Solo true hasta el primer fetch (éxito o error)
    isInitialLoading, // El estado original de React Query
    isError,
    error
  };
};
