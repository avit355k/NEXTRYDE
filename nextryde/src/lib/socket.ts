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

export const connectSocket = (userId: string) => {
    const socket = getSocket();

    if (!socket.connected) {
        socket.connect();
    }

    // Register identity after every successful connection.
    socket.off("connect");
    socket.on("connect", () => {
        console.log("Socket connected:", socket.id);
        socket.emit("identity", userId);
    });

    // Handle an already-connected socket.
    if (socket.connected) {
        socket.emit("identity", userId);
    }

    return socket;
};

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};