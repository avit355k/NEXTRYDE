import { Socket, io } from "socket.io-client";

let socket: Socket | null = null;

export const getSocket = () => {
    if (!socket) {
        socket = io(process.env.NEXT_PUBLIC_SOCKET_SERVER_URL!, {
            autoConnect: false,
            transports: ["websocket", "polling"],
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
        });
    }
    return socket;
}

let identityHandler: (() => void) | null = null;

export const connectSocket = (userId: string) => {
    const socket = getSocket();

    if (identityHandler) socket.off("connect", identityHandler);
    identityHandler = () => socket.emit("identity", userId);
    socket.on("connect", identityHandler);

    if (socket.connected) identityHandler();
    else socket.connect();

    return socket;
};

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};