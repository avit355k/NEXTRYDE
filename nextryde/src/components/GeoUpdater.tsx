"use client";

import { getSocket } from "@/lib/socket";
import { useEffect, useRef } from "react";

export default function GeoUpdater({ userId }: { userId: string }) {
    const socketRef = useRef<any>(null);

    useEffect(() => {
        if (!userId) return;
        if (!navigator.geolocation) return;

        socketRef.current = getSocket();
        socketRef.current.emit("identity", userId);

        const watcher = navigator.geolocation.watchPosition(({ coords }) => {
            socketRef.current.emit("update-location", {
                userId,
                latitude: coords.latitude,
                longitude: coords.longitude
            })
        }, (err) => {
            console.log(err);
        }, {
            enableHighAccuracy: true,
            maximumAge: 5000
        }
        )

        return () => { navigator.geolocation.clearWatch(watcher) }

    }, [userId]);

    return null; // Since this is a utility component, it returns null
}