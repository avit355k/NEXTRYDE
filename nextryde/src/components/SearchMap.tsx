"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

// import 'leaflet/dist/leaflet.css';

import L from "leaflet";
import { MapContainer, Marker, Polyline, TileLayer, useMap } from "react-leaflet";
import axios from "axios";
import { AnimatePresence, motion } from "motion/react";
import { MapPin, Navigation2 } from "lucide-react";


type LatLng = [number, number];

type SearchMapProps = {
    pickup: string;
    drop: string;
    onChange: (pickup: string, drop: string) => void;
    onDistance: Dispatch<SetStateAction<number | undefined>>;
};

function FitBounds({ p1, p2 }: { p1: LatLng; p2: LatLng }) {
    const map = useMap();
    useEffect(() => {
        map.invalidateSize();
        map.fitBounds([p1, p2], { padding: [72, 72], maxZoom: 15, animate: true, duration: 1 });
    }, [p1, p2, map]);
    return null;
}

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

const pickUpIcon = makeIcon("Pickup", "#16a34a");
const dropIcon = makeIcon("Drop", "#dc2626");

const geoCoding = async (q: string): Promise<LatLng | null> => {
    try {
        const { data } = await axios.get("https://photon.komoot.io/api/",
            {
                params: { q, limit: 1, },
            });

        if (!data.features || data.features.length === 0) {
            return null;
        }

        const [lon, lat] = data.features[0].geometry.coordinates;

        return [lat, lon];
    } catch (error) {
        console.error("Geocoding failed:", error);
        return null;
    }
};

export default function SearchMap({ pickup, drop, onChange, onDistance }: SearchMapProps) {

    const [p1, setP1] = useState<[number, number]>();
    const [p2, setP2] = useState<[number, number]>();
    const [fit, setFit] = useState<{ a: LatLng; b: LatLng }>();
    const [route, setRoute] = useState<LatLng[]>([]);
    const [km, setKm] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);

    const loadRoute = async (from: LatLng, to: LatLng, signal?: AbortSignal): Promise<boolean> => {
        try {
            const { data } = await axios.get(
                `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}`,
                { params: { overview: "full", geometries: "geojson" }, signal }
            );

            if (data.code !== "Ok" || !data.routes?.length) {
                setRoute([]);
                setKm(null);
                return false;
            }

            const r = data.routes[0];
            const distKm = +(r.distance / 1000).toFixed(2);
            setRoute(r.geometry.coordinates.map(([lon, lat]: number[]) => [lat, lon] as LatLng));
            setKm(distKm);
            onDistance(distKm);
            return true;
        } catch (error) {
            if (!axios.isCancel(error)) console.error("Route loading failed:", error);
            return false;
        }
    };

    const reverseGeocoding = async (lat: number, lon: number) => {
        try {
            const { data } = await axios.get("https://photon.komoot.io/reverse", {
                params: { lon: lon, lat: lat },
            });

            const p = data.features?.[0]?.properties;
            if (p) {
                const address = Array.from(
                    new Set([p.name, p.street, p.district, p.city, p.state, p.country].filter(Boolean))
                ).join(", ");
                return address;
            }

        } catch (error) {
            console.error(error);
        }
    }

    const dragPickUp = async (lat: number, lon: number) => {
        const addr = await reverseGeocoding(lat, lon);
        const next: LatLng = [lat, lon];
        setP1(next);
        if (p2) loadRoute(next, p2);

        onChange?.(addr!, drop);
    };

    const dragDrop = async (lat: number, lon: number) => {
        const addr = await reverseGeocoding(lat, lon);
        const next: LatLng = [lat, lon];
        setP2(next);
        // from = pickup, to = drop (this was reversed before)
        if (p1) loadRoute(p1, next);

        onChange?.(pickup, addr!);
    };



    useEffect(() => {
        if (!pickup || !drop) {
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        setLoading(true);

        (async () => {
            const [a, b] = await Promise.all([geoCoding(pickup), geoCoding(drop)]);
            if (controller.signal.aborted || !a || !b) return;

            if (!a || !b) {
                setRoute([]);
                setKm(null);
                setLoading(false);
                return;
            }

            setP1(a);
            setP2(b);
            setFit({ a, b });
            await loadRoute(a, b, controller.signal);
            if (!controller.signal.aborted) setLoading(false);
        })();

        return () => controller.abort();
    }, [pickup, drop]);

    return (
        <div className="relative h-full w-full bg-zinc-100">

            <MapContainer
                style={{ width: "100%", height: "100%" }}
                center={p1 ?? [21, 78]}
                zoom={13}
                zoomControl={false}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    url={`https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${process.env.NEXT_PUBLIC_CARTO_KEY}`}
                    subdomains="abcd"
                    maxZoom={16}
                />

                {p1 && p2 && <FitBounds p1={p1} p2={p2} />}
                {route.length > 0 && (
                    <Polyline
                        positions={route}
                        pathOptions={{ color: "#0a0a0a", weight: 6, lineCap: "round", lineJoin: "round" }}
                    />
                )}
                {p1 && <Marker position={p1} icon={pickUpIcon} draggable
                    eventHandlers={{
                        dragend: e => {
                            const m = e.target.getLatLng();
                            dragPickUp(m.lat, m.lng)
                        }
                    }}
                />}
                {p2 && <Marker position={p2} icon={dropIcon} draggable
                    eventHandlers={{
                        dragend: e => {
                            const m = e.target.getLatLng();
                            dragDrop(m.lat, m.lng)
                        }
                    }}
                />}
            </MapContainer >

            <AnimatePresence>
                {loading && (
                    <motion.div
                        key="loader"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.45 }}
                        className="absolute inset-0 z-1000 flex flex-col items-center justify-center gap-4 bg-white/10 backdrop-blur-md"
                    >
                        <div className="relative flex h-14 w-14 items-center justify-center">
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-0 rounded-full border-2 border-transparent border-t-zinc-900"
                            />
                            <MapPin size={15} className="text-zinc-800" />
                        </div>
                        <div className="text-center">
                            <p className="text-xs font-black uppercase tracking-[0.22em] text-zinc-900">loading map</p>
                            <p className="mt-0.5 text-[10px] font-medium tracking-wider text-zinc-400">plotting your route</p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {!loading && km != null && (
                    <motion.div
                        key="distance"
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute bottom-14 left-4 z-900 flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 shadow-lg"
                    >
                        <Navigation2 size={13} className="text-zinc-900" />
                        <span className="text-xs font-bold text-zinc-900">{km} km</span>
                        <span className="h-3 w-px bg-zinc-200" />
                        <span className="text-xs text-zinc-600">~{Math.max(3, Math.round((km / 25) * 60))} min</span>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}