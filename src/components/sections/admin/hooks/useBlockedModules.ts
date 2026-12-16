import { useMaintenance } from "@/components/maintenance/hooks/useMaintenance";
import { usePostToggleModule } from "@/components/maintenance/hooks/usePostToggleModule";
import { SocketContext } from "@/context/SocketContext";
import { responseModuleData } from "@/services/maintenance/models/maintenaceResponseStatus.interface";
import { ModuleUpdateEvent } from "@/services/maintenance/models/moduleUpdateEvent.interface";
import { useToastMessageStore } from "@/store/ToastMessageStore";
import { useContext, useEffect, useState } from "react";

const applyModuleUpdate = (
    prevModules: responseModuleData[] | undefined,
    data: ModuleUpdateEvent,
): responseModuleData[] | undefined =>
    prevModules?.map((module) =>
        module.moduleName === data.moduleName
            ? { ...module, isBlocked: data.isBlocked }
            : module,
    );

export function useBlockedModules() {
    const { socket } = useContext(SocketContext);
    const { maintenanceData } = useMaintenance();
    const { mutateAsync: toggleModule, isPending } = usePostToggleModule();
    const { setParams } = useToastMessageStore((state) => state);
    const [modules, setModules] = useState<responseModuleData[] | undefined>(maintenanceData?.data ?? []);

    // Cuando llegan datos nuevos del servidor reemplazan a la lista local
    // (ajuste durante el render, sin efecto).
    const [syncedData, setSyncedData] = useState(maintenanceData);
    if (maintenanceData !== syncedData) {
        setSyncedData(maintenanceData);
        if (maintenanceData) setModules(maintenanceData.data);
    }

    useEffect(() => {
        const handleUpdateModule = (data: ModuleUpdateEvent) => {
            setModules((prevModules) => applyModuleUpdate(prevModules, data));
        };
        socket?.on("update-module", handleUpdateModule);

        return () => {
            socket?.off("update-module", handleUpdateModule);
        };
    }, [socket]);

    const handleToggleModule = async (moduleName: string, status: boolean) => {
        await toggleModule({ moduleName, status })
            .then(() => {
                setParams({
                    message: "¡Éxito!",
                    description: `El módulo ${moduleName} ha sido ${status ? "bloqueado" : "habilitado"}.`,
                    typeMessage: "info",
                    show: true,
                });
            })
            .catch((err) => {
                setParams({
                    message: "Error",
                    description: `No se pudo actualizar el módulo ${moduleName}.`,
                    typeMessage: "error",
                    show: true,
                });
                console.error("Error toggling module:", err);
            });
    };

    return {
        modules,
        handleToggleModule,
        isPending
    };
};
