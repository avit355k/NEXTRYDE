"use client";

import { Button } from "@/components/ui/button";
import { vehicleType } from "@/models/vehicle.model";
import axios from "axios";
import { ArrowLeft, LocateFixed, Phone } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Place = {
    id: string;
    name: string;
    city?: string;
    state?: string;
    country?: string;
    countryCode?: string;
    lat: number;
    lng: number
}

export default function BookingPage() {
    const router = useRouter();
    const [vehicle, setVehicle] = useState<vehicleType>();
    const [mobile, setMobile] = useState("");
    const [pickup, setPickUp] = useState("");
    const [drop, setDrop] = useState("");
    const [pickUpCountry, setPickUpCountry] = useState("");
    const [pickUpLat, setPickUpLat] = useState<number>();
    const [pickUpLon, setPickUpLon] = useState<number>();
    const [dropCountry, setDropCountry] = useState("");
    const [dropLat, setDropLat] = useState<number>();
    const [dropLon, setDropLon] = useState<number>();

    const [pickUpSuggestions, setPickUpSuggestions] = useState<Place[]>();
    const [dropSuggestions, setDropSuggestions] = useState<Place[]>();
    const [locating, setLocating] = useState(false);


    const progress = [!!vehicle, !!(mobile.length == 10), !!pickup, !!drop].filter(Boolean).length;
    const canContinue = !!(vehicle && mobile && pickup && drop && pickUpLat && pickUpLon && dropLat && dropLon)

    const stepVariants = {
        hidden: { opacity: 0, y: 16 },
        visible: { opacity: 1, y: 0 }
    }

    const VEHICLE = [
        { id: "bike", label: "Bike", icon: "/icons/bike.svg", desc: "Quick Rides" },
        { id: "scooter", label: "Scooter", icon: "/icons/scooter.svg", desc: "Easy Rides" },
        { id: "auto", label: "Auto", icon: "/icons/auto.svg", desc: "Pocket Friendly" },
        { id: "taxi", label: "Taxi", icon: "/icons/cab.svg", desc: "4 Seater" },
        { id: "sedan", label: "Sedan", icon: "/icons/sedan.svg", desc: "Extra Comfort" },
        { id: "suv", label: "SUV/XL", icon: "/icons/suv.svg", desc: "Spacious 6-seater" },
        { id: "parcel", label: "Parcel", icon: "/icons/parcel.svg", desc: "Package Delivery" },
    ];
    // search address
    const serachAddress = async (q: string, setResults: (r: Place[]) => void, restrict?: string | null) => {
        try {
            if (!q || q.trim().length < 3) {
                setResults([]);
                return;
            }
            const { data } = await axios.get("https://photon.komoot.io/api/", {
                params: { q: q.trim(), limit: 8, lang: "en" },
            });
            console.log(data);
            let results: Place[] = (data.features ?? []).map((f: any, i: number) => ({
                id: `${f.properties.osm_type ?? "X"}-${f.properties.osm_id}-${i}`,
                name: f.properties.name ?? f.properties.street ?? "",
                city: f.properties.city,
                state: f.properties.state,
                country: f.properties.country,
                countryCode: f.properties.countrycode,
                lat: f.geometry.coordinates[1],
                lng: f.geometry.coordinates[0],
            }));

            if (restrict) {
                results = results.filter(r => r.country == restrict)
            }
            const seen = new Set<string>();
            results = results.filter(r => (seen.has(r.id) ? false : (seen.add(r.id), true)));

            setResults(results);
        } catch (error) {
            console.error(error);
            setResults([]);
        }
    }

    const suggestions = (p: Place) => Array.from(new Set([p.name, p.city, p.state, p.country].filter(Boolean))).join(", ");
    //current location
    const userCurrentLocation = () => {
        if (!navigator.geolocation) return;
        setLocating(true);

        navigator.geolocation.getCurrentPosition(async ({ coords }) => {
            const { latitude, longitude } = coords;
            try {
                const { data } = await axios.get("https://photon.komoot.io/reverse", {
                    params: { lon: longitude, lat: latitude },
                });
                console.log(data)

                const p = data.features?.[0]?.properties;
                if (p) {
                    const address = Array.from(
                        new Set([p.name, p.street, p.district, p.city, p.state, p.country].filter(Boolean))
                    ).join(", ");
                    console.log(address);
                    setPickUp(address);
                    setPickUpCountry(p.country ?? "");
                }
                // store coords even if the address lookup came back empty
                setPickUpLat(latitude);
                setPickUpLon(longitude);
                setPickUpSuggestions([]);
            } catch (error) {
                console.error(error);
            } finally {
                setLocating(false);
            }
        },
            (err) => {
                console.error(err.message);   // e.g. permission denied
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    return (
        <main className="min-h-screen bg-zinc-100 flex items-center justify-center px-4 py-6">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
                className="w-full max-w-md"
            >
                <div className="flex items-center gap-4 mb-6 px-1">
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="w-11 h-11 flex items-center justify-center rounded-full bg-white shadow-md hover:bg-gray-100 transition-colors duration-200"
                        onClick={() => router.push("/")}
                    >
                        <ArrowLeft size={13} />
                    </motion.button>

                    <div className="flex-1 min-w-0">
                        <h1 className="text-zinc-900 text-xl font-black tracking-tight">Book a ride</h1>
                        <p className="text-zinc-400 text-xs mt-0.5">Fill in the details below</p>

                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        {
                            [0, 1, 2, 3].map((d, i) => (
                                <motion.div key={i}
                                    animate={{ width: i < progress ? 20 : 8, background: i < progress ? "#09090b" : "#d4d4d8" }}
                                    transition={{ duration: 0.3 }}
                                    className="h-2 rounded-full"
                                />
                            ))
                        }
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-[0_8px_40px_rgba(0,0,0,0.08)]">
                    <div className="h-1 bg-zinc-900 w-full" />
                    <div className="p-6 space-y-7">
                        {/* vehicle */}
                        <motion.div
                            variants={stepVariants}
                            initial={"hidden"}
                            animate={"visible"}
                            transition={{ delay: 0.95 }}
                        >
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-5 h-5 rounded-full bg-zinc-900 flex items-center justify-center shrink-0">
                                    <span className="text-white font-black text-[9px]"> 1</span>
                                </div>
                                <p className="text-xs font-bold text-zinc-500 tracking-widest uppercase">
                                    Chhose Vehicle
                                </p>

                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                                {VEHICLE.map((item, index) => {
                                    const active = vehicle == item.id;
                                    return (
                                        <motion.div key={index}
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.96 }}
                                            onClick={() => setVehicle(item.id as vehicleType)}
                                            className={`rounded-2xl border p-3.5 flex gap-3 items-center transition
                                        ${active ? "bg-black text-white border-black " :
                                                    "bg-gray-200 hover:border-black"}`
                                            }>
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center
                                                   ${active ? "bg-white text-black " : "bg-black text-white"}`
                                            }>
                                                <img
                                                    src={item.icon}
                                                    alt={item.label}
                                                    className={`w-7 h-7 ${active ? "invert-0" : "invert"}`}
                                                />
                                            </div>

                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold">
                                                    {item.label}
                                                </p>
                                                <p className={`text-xs ${active ? "text-gray-300" : " text-gray-500"}`}>
                                                    {item.desc}
                                                </p>
                                            </div>
                                        </motion.div>
                                    )

                                })}
                            </div>
                        </motion.div>

                        <div className="bg-zinc-200 h-px" />
                        {/* mobile */}
                        <motion.div
                            variants={stepVariants}
                            initial={"hidden"}
                            animate={"visible"}
                            transition={{ delay: 0.95 }}
                        >
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-5 h-5 rounded-full bg-zinc-900 flex items-center justify-center shrink-0">
                                    <span className="text-white font-black text-[9px]"> 2</span>
                                </div>
                                <p className="text-xs font-bold text-zinc-500 tracking-widest uppercase">
                                    Mobile
                                </p>

                            </div>

                            <div className="flex items-center gap-3 bg-zinc-50 border border-zinc-200 rounded-2xl px-4 py-3
                                                    focus-within:border-zinc-900 focus-within:bg-white transition-all"
                            >
                                <Phone size={16} className="text-zinc-400 shrink-0" />
                                <input
                                    type="tel"
                                    inputMode="numeric"
                                    maxLength={10}
                                    value={mobile}
                                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                                    placeholder="10-digit mobile number"
                                    className="flex-1 bg-transparent outline-none text-sm text-zinc-900 placeholder:text-zinc-400"
                                />
                            </div>


                        </motion.div>

                        <div className="bg-zinc-200 h-px" />
                        {/* select routes */}
                        <motion.div variants={stepVariants} initial="hidden" animate="visible" transition={{ delay: 0.3 }}>
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-5 h-5 rounded-full bg-zinc-900 flex items-center justify-center shrink-0">
                                    <span className="text-white font-black text-[9px]">3</span>
                                </div>
                                <p className="text-xs font-bold text-zinc-500 tracking-widest uppercase">Enter Route</p>
                            </div>

                            <div className="bg-zinc-50 border border-zinc-200 rounded-2xl overflow-visible ">
                                <div className="relative z-20 ">
                                    <div className="flex items-center gap-3 px-4 py-3.5 focus-within:bg-white rounded-t-2xl transition-colors">
                                        <div className="flex flex-col items-center shrink-0">
                                            <div className="w-3 h-3 rounded-full bg-zinc-900 border-2 border-white shadow" />
                                            <div className="w-px h-5 bg-zinc-300 mt-1" />
                                        </div>

                                        <input value={pickup}
                                            onChange={(e) => {
                                                setPickUp(e.target.value)
                                                serachAddress(e.target.value, setPickUpSuggestions)
                                            }}
                                            placeholder="Enter pickup address"
                                            className="flex-1 bg-transparent text-sm font-semibold text-zinc-900 placeholder:text-zinc-400 outline-none"
                                        />
                                        <AnimatePresence>
                                            {pickUpSuggestions && pickUpSuggestions.length > 0 && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -4, scale: 0.98 }}
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                                                    className="absolute left-0 right-0 bottom-full mb-1 bg-white border border-zinc-200 rounded-2xl shadow-lg max-h-60 overflow-y-auto z-30">
                                                    {pickUpSuggestions.map((p) => (
                                                        <button
                                                            key={p.id}
                                                            type="button"
                                                            className="w-full text-left px-4 py-3 text-sm hover:bg-zinc-100"
                                                            onClick={() => {
                                                                setPickUp([p.name, p.city, p.state, p.country].filter(Boolean).join(", "));
                                                                setPickUpCountry(p.country ?? "");
                                                                setPickUpLat(p.lat);
                                                                setPickUpLon(p.lng);
                                                                setPickUpSuggestions([]);
                                                            }}
                                                        >
                                                            <span className="font-semibold">{p.name}</span>
                                                            <span className="text-zinc-400">
                                                                {[p.city, p.state, p.country].filter(Boolean).length > 0 && ", "}
                                                                {[p.city, p.state, p.country].filter(Boolean).join(", ")}
                                                            </span>
                                                        </button>
                                                    ))}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        <motion.button
                                            whileTap={{ scale: 0.88 }}
                                            className="w-8 h-8 rounded-xl bg-zinc-200 hover:bg-zinc-300 transition-colors
                                            flex items-center justify-center shrink-0"
                                            onClick={userCurrentLocation}
                                            disabled={locating}
                                        >
                                            <LocateFixed size={18} className={`${locating ? "animate-spin" : ""}`} />
                                        </motion.button>
                                    </div>

                                    <div className="bg-zinc-200 h-px mx-4" />

                                    <div className="flex items-center gap-3 px-4 py-3.5 focus-within:bg-white rounded-t-2xl transition-colors">
                                        <div className="flex flex-col items-center shrink-0">
                                            <div className="w-3 h-3 rounded-full bg-zinc-900 border-2 border-white shadow" />
                                            <div className="w-px h-5 bg-zinc-300 mt-1" />
                                        </div>

                                        <input value={drop}
                                            onChange={(e) => {
                                                setDrop(e.target.value)
                                                serachAddress(e.target.value, setDropSuggestions, pickUpCountry)
                                            }}
                                            disabled={!pickUpCountry}
                                            placeholder={!pickUpCountry ? "Set Pick up location" : "Enter Destination"}
                                            className="flex-1 bg-transparent text-sm font-semibold text-zinc-900 placeholder:text-zinc-400 outline-none"
                                        />
                                        <AnimatePresence>
                                            {dropSuggestions && dropSuggestions.length > 0 && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -4, scale: 0.98 }}
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                                                    className="absolute left-0 right-0 bottom-full mb-1 bg-white border border-zinc-200 rounded-2xl shadow-lg max-h-60 overflow-y-auto z-30">
                                                    {dropSuggestions.map((p) => (
                                                        <button
                                                            key={p.id}
                                                            type="button"
                                                            className="w-full text-left px-4 py-3 text-sm hover:bg-zinc-100"
                                                            onClick={() => {
                                                                setDrop([p.name, p.city, p.state, p.country].filter(Boolean).join(", "));
                                                                setDropCountry(p.country ?? "");
                                                                setDropLat(p.lat);
                                                                setDropLon(p.lng);
                                                                setDropSuggestions([]);
                                                            }}
                                                        >
                                                            <span className="font-semibold">{p.name}</span>
                                                            <span className="text-zinc-400">
                                                                {[p.city, p.state, p.country].filter(Boolean).length > 0 && ", "}
                                                                {[p.city, p.state, p.country].filter(Boolean).join(", ")}
                                                            </span>
                                                        </button>
                                                    ))}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            </div>




                        </motion.div>


                        <Button
                            disabled={!canContinue}
                            className="w-full h-11 bg-black text-white hover:bg-black/90"
                            onClick={() => {
                                router.push(`/user/search?pickup=${encodeURIComponent(pickup)}&drop=${encodeURIComponent(drop)}&vehicle=${vehicle}&mobile=${encodeURIComponent(mobile)}&pickUpLat=${pickUpLat}&pickUpLon=${pickUpLon}&dropLat=${dropLat}&dropLon=${dropLon}`);
                            }}
                        >
                            Continue
                        </Button>


                    </div>


                </div>
            </motion.div>
        </main>
    );
}