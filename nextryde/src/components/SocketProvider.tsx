
"use client";

import { useEffect } from "react";
import { useSelector } from "react-redux";
import { connectSocket, disconnectSocket } from "@/lib/socket";
import { RootState } from "@/redux/store";

export default function SocketProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const userData = useSelector((state: RootState) => state.user.userData);

    const userId = userData?._id?.toString();

    useEffect(() => {
        if (!userId) return;

        const socket = connectSocket(userId);

        return () => {
            disconnectSocket();
        };
    }, [userId]);

    return <>{children}</>;
}
