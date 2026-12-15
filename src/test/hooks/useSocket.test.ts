/* eslint-disable @typescript-eslint/no-explicit-any */
import { useSocket } from "@/hooks/useSocket";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { io } from "socket.io-client";

vi.mock("socket.io-client");

// Socket falso con el comportamiento relevante del real: estado `connected`,
// connect()/disconnect() y emisión de eventos a los listeners registrados.
function createFakeSocket() {
    const handlers: Record<string, Set<() => void>> = {};
    const emit = (event: string) => handlers[event]?.forEach((h) => h());
    const socket = {
        connected: false,
        on: vi.fn((event: string, cb: () => void) => {
            (handlers[event] ??= new Set()).add(cb);
        }),
        off: vi.fn((event: string, cb: () => void) => {
            handlers[event]?.delete(cb);
        }),
        connect: vi.fn(),
        disconnect: vi.fn(() => {
            socket.connected = false;
            emit("disconnect");
        }),
        // Simula que el servidor acepta la conexión
        simulateConnect: () => {
            socket.connected = true;
            emit("connect");
        },
        listenerCount: (event: string) => handlers[event]?.size ?? 0,
    };
    return socket;
}

let fakeSocket: ReturnType<typeof createFakeSocket>;

describe("useSocket", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        fakeSocket = createFakeSocket();
        vi.mocked(io).mockImplementation((() => fakeSocket) as any);
    });

    it("should not open any connection during the server render", () => {
        const Probe = () => {
            const { socket, online } = useSocket("ws://localhost");
            return createElement("span", null, `${socket === null}-${online}`);
        };

        // jsdom siempre define `window`; se quita para simular el servidor.
        vi.stubGlobal("window", undefined);
        let html: string;
        try {
            html = renderToString(createElement(Probe));
        } finally {
            vi.unstubAllGlobals();
        }

        expect(io).not.toHaveBeenCalled();
        expect(html).toBe("<span>true-false</span>");
    });

    it("should create the socket without auto connecting and connect after mount", () => {
        const { result } = renderHook(() => useSocket("ws://localhost"));

        expect(io).toHaveBeenCalledWith("ws://localhost", { transports: ["websocket"], autoConnect: false });
        expect(fakeSocket.connect).toHaveBeenCalledTimes(1);
        expect(result.current.socket).toBe(fakeSocket);
        expect(result.current.online).toBe(false);
    });

    it("should set online=true on connect and false on disconnect", () => {
        const { result } = renderHook(() => useSocket("ws://localhost"));

        act(() => fakeSocket.simulateConnect());
        expect(result.current.online).toBe(true);

        act(() => fakeSocket.disconnect());
        expect(result.current.online).toBe(false);

        act(() => fakeSocket.simulateConnect());
        expect(result.current.online).toBe(true);
    });

    it("should report online even if the connection happened before the subscription (race condition)", () => {
        // Conecta en cuanto se llama connect(), antes de que el hook lea el estado.
        fakeSocket.connect.mockImplementation(() => fakeSocket.simulateConnect());

        const { result } = renderHook(() => useSocket("ws://localhost"));

        expect(result.current.online).toBe(true);
    });

    it("should disconnect and remove its listeners on unmount", () => {
        const { unmount } = renderHook(() => useSocket("ws://localhost"));
        expect(fakeSocket.listenerCount("connect")).toBe(1);

        unmount();

        expect(fakeSocket.disconnect).toHaveBeenCalledTimes(1);
        expect(fakeSocket.listenerCount("connect")).toBe(0);
        expect(fakeSocket.listenerCount("disconnect")).toBe(0);
    });

    it("should keep the same socket instance if serverPath does not change", () => {
        const { result, rerender } = renderHook(({ path }) => useSocket(path), {
            initialProps: { path: "ws://localhost" },
        });
        const firstSocket = result.current.socket;

        rerender({ path: "ws://localhost" });

        expect(result.current.socket).toBe(firstSocket);
        expect(io).toHaveBeenCalledTimes(1);
    });

    it("should close the old socket and create a new one if serverPath changes", () => {
        const { rerender } = renderHook(({ path }) => useSocket(path), {
            initialProps: { path: "ws://localhost" },
        });
        const oldSocket = fakeSocket;
        fakeSocket = createFakeSocket();
        vi.mocked(io).mockImplementation((() => fakeSocket) as any);

        rerender({ path: "ws://otherhost" });

        expect(oldSocket.disconnect).toHaveBeenCalledTimes(1);
        expect(io).toHaveBeenLastCalledWith("ws://otherhost", { transports: ["websocket"], autoConnect: false });
        expect(fakeSocket.connect).toHaveBeenCalledTimes(1);
    });
});
