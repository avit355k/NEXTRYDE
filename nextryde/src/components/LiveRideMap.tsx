"use client";

import axios from "axios";
import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { MapContainer, Marker, Polyline, TileLayer, useMap } from "react-leaflet";

const makeIcon = (label: string, color: string) =>
    L.divIcon({
        html: `
            <div style="display:flex;flex-direction:column;align-items:center;width:90px;height:58px;">
                <div style="background:${color};color:#fff;font:600 12px/1 system-ui,sans-serif;padding:6px 10px;border-radius:999px;box-shadow:0 2px 6px rgba(0,0,0,.25);white-space:nowrap;">
                    ${label}
                </div>
                <div style="width:2px;height:14px;background:${color};"></div>
                <div style="width:12px;height:12px;border-radius:50%;background:${color};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);"></div>
            </div>`,
        className: "",
        iconSize: [90, 58],
        iconAnchor: [45, 58],
    });

const DriverMakeIcon = () =>
    L.divIcon({
        html: `
            <div style="
                width:35px;
                height:35px;
                background:#ffcc00;
                border:2px solid #20242c;
                border-radius:50%;
                display:flex;
                align-items:center;
                justify-content:center;
                box-shadow:0 2px 5px rgba(0,0,0,.35);
            ">
                <span style="
                    color:#20242c;
                    font-family:Arial Black, sans-serif;
                    font-size:24px;
                    font-weight:900;
                    line-height:1;
                ">D</span>
            </div>
        `,
        className: "",
        iconSize: [39, 39],
        iconAnchor: [19.5, 19.5],
    });

const pickUpIcon = makeIcon("Pickup", "#16a34a");
const dropIcon = makeIcon("Drop", "#dc2626");
const driverIcon = DriverMakeIcon();

type LiveRideMapProps = {
    driverLocation?: [number, number] | null;
    pickupLocation?: [number, number] | null;
    dropLocation?: [number, number] | null;
    mapStatus?: "arriving" | "ongoing" | "completed";
    onStats?: (distanceToPickUp: number, distanceToDrop: number, etaToPickUp: number, etaToDrop: number) => void;
};

// MAP SIZE

function MapResizeHandler() {
    const map = useMap();

    useEffect(() => {
        const resizeObserver = new ResizeObserver(() => {
            map.invalidateSize({ pan: false });
        });

        const container = map.getContainer();

        resizeObserver.observe(container);

        return () => {
            resizeObserver.disconnect();
        };
    }, [map]);

    return null;
}

export default function LiveRideMap({ driverLocation, pickupLocation, dropLocation, mapStatus, onStats }: LiveRideMapProps) {

    const [routeToPickup, setRouteToPickup] = useState<[number, number][]>([]);
    const [routeToDrop, setRouteToDrop] = useState<[number, number][]>([]);

    // Keep latest callback without restarting route requests.
    const onStatsRef = useRef(onStats);

    useEffect(() => {
        onStatsRef.current = onStats;
    }, [onStats]);


    useEffect(() => {
        if (!driverLocation || !pickupLocation || !dropLocation) return;
        const controller = new AbortController();

        const [pLat, pLon] = pickupLocation;
        const [dLat, dLon] = dropLocation;
        const [drLat, drLon] = driverLocation;

        const getRoute = async (from: [number, number], to: [number, number]) => {
            try {
                const { data } = await axios.get(
                    `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}`,
                    { params: { overview: "full", geometries: "geojson" }, signal: controller.signal }
                );

                if (data.code !== "Ok" || !data.routes?.length) {
                    return false;
                }

                return data.routes[0];

            } catch (error) {
                if (!axios.isCancel(error)) console.error("Route loading failed:", error);
                return false;
            }
        }

        const fetchRoute = async () => {
            try {
                if (mapStatus === "arriving") {

                    const pickUpRoute = await getRoute(
                        [drLat, drLon],
                        [pLat, pLon]
                    );

                    const dropRoute = await getRoute(
                        [drLat, drLon],
                        [dLat, dLon]
                    );
                    if (controller.signal.aborted) return;

                    if (pickUpRoute) {
                        setRouteToPickup(
                            pickUpRoute.geometry.coordinates.map(
                                ([lon, lat]: [number, number]) => [lat, lon]
                            )
                        );
                    } else {
                        setRouteToPickup([]);
                    }

                    if (dropRoute) {
                        setRouteToDrop(
                            dropRoute.geometry.coordinates.map(
                                ([lon, lat]: [number, number]) => [lat, lon]
                            )
                        );
                    } else {
                        setRouteToDrop([]);
                    }

                    onStatsRef.current?.(
                        pickUpRoute ? pickUpRoute.distance / 1000 : 0,
                        dropRoute ? dropRoute.distance / 1000 : 0,
                        pickUpRoute ? pickUpRoute.duration : 0,
                        dropRoute ? dropRoute.duration : 0
                    );

                } else if (mapStatus === "ongoing") {

                    setRouteToPickup([]);

                    const dropRoute = await getRoute(
                        [drLat, drLon],
                        [dLat, dLon]
                    );

                    if (controller.signal.aborted) return;

                    if (dropRoute) {
                        setRouteToDrop(
                            dropRoute.geometry.coordinates.map(
                                ([lon, lat]: [number, number]) => [lat, lon]
                            )
                        );
                    } else {
                        setRouteToDrop([]);
                    }

                    onStatsRef.current?.(
                        0,
                        dropRoute ? dropRoute.distance / 1000 : 0,
                        0,
                        dropRoute ? dropRoute.duration : 0
                    );

                } else {
                    setRouteToPickup([]);
                    setRouteToDrop([]);
                }

            } catch (error) {
                console.error(error);
            }
        };

        fetchRoute();

        return () => {
            controller.abort();
        }

    }, [driverLocation, pickupLocation, dropLocation, mapStatus]);

    const showPickUpMarker = mapStatus === "arriving";
    const showPickUpRoute =
        mapStatus === "arriving" && routeToPickup.length > 0;

    const showDropRoute =
        mapStatus !== "completed" && routeToDrop.length > 0;

    return (
        <div className="relative h-full w-full bg-zinc-100">
            <MapContainer
                style={{ width: "100%", height: "100%" }}
                center={pickupLocation ?? [21, 78]}
                zoom={13}
                zoomControl={false}
            >
                <MapResizeHandler />
                
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    url={`https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${process.env.NEXT_PUBLIC_CARTO_KEY}`}
                    subdomains="abcd"
                    maxZoom={16}
                />

                {pickupLocation && <Marker position={pickupLocation} icon={pickUpIcon} />}
                {dropLocation && <Marker position={dropLocation} icon={dropIcon} />}

                {driverLocation && <Marker position={driverLocation} icon={driverIcon} />}

                {showPickUpRoute && (
                    <Polyline
                        positions={routeToPickup}
                        pathOptions={{
                            color: "#0a0a0a", weight: 6, lineCap: "round", lineJoin: "round"
                        }}
                    />
                )}

                {showDropRoute && (
                    <Polyline
                        positions={routeToDrop}
                        pathOptions={{
                            color: "#414A4C", weight: 6, dashArray: "2 10", lineCap: "round", lineJoin: "round"
                        }}
                    />
                )}

            </MapContainer >
        </div>
    );
}