import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { io, type Socket } from "socket.io-client";

export const useSocket = (serverPath: string) => {
    // Solo en el navegador: en el render del servidor no se abre ninguna conexión.
    // autoConnect: false para conectar recién cuando el efecto se monta (y poder cerrar al desmontar).
    const socket = useMemo<Socket | null>(() => {
        if (typeof window === 'undefined') return null;
        return io(serverPath, {
            transports: ['websocket'],
            autoConnect: false,
        });
    }, [serverPath]);

    useEffect(() => {
        if (!socket) return;
        socket.connect();

        return () => {
            socket.disconnect();
        };
    }, [socket]);

    // `online` se lee del estado real del socket (socket.connected), así no se pierde
    // un "connect" que ocurra antes de que React registre la suscripción.
    const subscribe = useCallback((onChange: () => void) => {
        if (!socket) return () => {};
        socket.on('connect', onChange);
        socket.on('disconnect', onChange);

        return () => {
            socket.off('connect', onChange);
            socket.off('disconnect', onChange);
        };
    }, [socket]);

    const online = useSyncExternalStore(
        subscribe,
        () => socket?.connected ?? false,
        () => false
    );

    return {
        socket,
        online,
    };
}
