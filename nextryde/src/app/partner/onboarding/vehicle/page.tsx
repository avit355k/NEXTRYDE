"use client"

import { Button } from "@/components/ui/button";
import { ArrowLeft, CircleDashed } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import axios from "axios";

const VEHICLE = [
    { id: "bike", label: "Bike", icon: "/icons/bike.svg", desc: "Quick Rides" },
    { id: "scooter", label: "Scooter", icon: "/icons/scooter.svg", desc: "Easy Rides" },
    { id: "auto", label: "Auto", icon: "/icons/auto.svg", desc: "Pocket Friendly" },
    { id: "taxi", label: "Taxi", icon: "/icons/cab.svg", desc: "4 Seater" },
    { id: "sedan", label: "Sedan", icon: "/icons/sedan.svg", desc: "Extra Comfort" },
    { id: "suv", label: "SUV/XL", icon: "/icons/suv.svg", desc: "Spacious 6-seater" },
    { id: "parcel", label: "Parcel", icon: "/icons/parcel.svg", desc: "Package Delivery" },
];

export default function Page() {
    const router = useRouter();
    const [vehicleType, setVehicleType] = useState("");
    const [vehicleNumber, setVehicleNumber] = useState("");
    const [vehicleModel, setVehicleModel] = useState("");

    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState("");

    const handleContinue = async () => {
        setErr("");
        setLoading(true);
        try {
            const { data } = await axios.post("/api/partner/onboarding/vehicle", {
                type: vehicleType,
                number: vehicleNumber,
                vehicleModel: vehicleModel
            });
            console.log(data);

            router.push("/partner/onboarding/documents");
        } catch (error: any) {
            console.error(error);
            const errMessage = error.response?.data?.message;
            setErr(errMessage || "An error occurred");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const getVehicle = async () => {
            try {
                const { data } = await axios.get('/api/partner/onboarding/vehicle');

                if (data?.vehicle) {
                    setVehicleType(data.vehicle.type ?? "");
                    setVehicleModel(data.vehicle.vehicleModel ?? "");
                    setVehicleNumber(data.vehicle.number ?? "");
                }
            } catch (error: any) {
                console.error(
                    "Failed to fetch vehicle:",
                    error.response?.data || error
                );
            }
        };
        getVehicle();
    }, []);

    return (
        <div className="min-h-screen bg-white flex items-center justify-center px-4">

            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="w-full max-w-xl bg-white rounded-3xl border border-gray-200 p-6 sm:p-8
                shadow-[0_25px_70px_rgba(0,0,0,0.15)]"
            >
                <div className="relative text-center">
                    <Button variant="ghost" className="absolute left-0 top-0 w-9 h-9 flex items-center justify-center rounded-full"
                        onClick={() => router.back()}>
                        <ArrowLeft size={18} />
                    </Button>

                    <p className="text-xs text-gray-500 font-medium">
                        step 1 of 3
                    </p>

                    <h1 className="text-2xl font-bold mt-1">
                        Vehicle Details
                    </h1>
                    <p className="text-sm text-gray-500 mt-2">
                        Add your Vehicle Information
                    </p>
                </div>

                <div className="mt-8 space-y-6">

                    <div>
                        <p className="text-xs font-semibold text-gray-500 mb-3">Vehicle Type</p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">

                            {VEHICLE.map((item, index) => {
                                // const Icon = item.icon;
                                const active = vehicleType == item.id;
                                return (
                                    <motion.div key={index}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.96 }}
                                        onClick={() => setVehicleType(item.id)}
                                        className={`rounded-2xl border p-4 flex flex-col items-center transition
                                        ${active ? "bg-black text-white border-black " :
                                                "bg-gray-200 hover:border-black"}`
                                        }
                                    >
                                        <div className={`w-11 h-11 rounded-full flex items-center justify-center
                                        ${active ? "bg-white text-black " : "bg-black text-white"}`
                                        }>
                                            <img
                                                src={item.icon}
                                                alt={item.label}
                                                className={`w-7 h-7 ${active ? "invert-0" : "invert"}`}
                                            />
                                        </div>

                                        <div className="text-sm font-semibold">
                                            {item.label}
                                        </div>
                                        <p className={`text-xs ${active ? "text-gray-300" : " text-gray-500"}`}>
                                            {item.desc}
                                        </p>
                                    </motion.div>
                                )
                            })}
                        </div>
                    </div>

                    {/* vehicle model */}
                    <div>
                        <label htmlFor="vm" className="text-xs font-semibold text-gray-500">Vehicle Model</label>
                        <input
                            type="text"
                            id="vm"
                            placeholder="Tata Tiago"
                            value={vehicleModel}
                            onChange={(e) => setVehicleModel(e.target.value)}
                            className="mt-2 w-full border-b border-gray-300 pb-2 text-sm 
                            focus:outline-none focus:border-black transition" />
                    </div>

                    {/* vehicle number */}
                    <div>
                        <label htmlFor="vn" className="text-xs font-semibold text-gray-500">Vehicle Number</label>
                        <input
                            type="text"
                            id="vn"
                            placeholder="WB04F7728"
                            value={vehicleNumber}
                            onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                            className="mt-2 w-full border-b border-gray-300 pb-2 text-sm 
                            focus:outline-none focus:border-black transition" />
                    </div>

                </div>
                {err &&
                    <p className="text-red-500 mt-1 text-sm">*{err}</p>
                }

                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="mt-8 w-full h-14 rounded-2xl bg-black text-white font-semibold
                    flex items-center justify-center gap-2 disabled:opacity-40 transition"
                    onClick={handleContinue} disabled={loading}
                >
                    {!loading ? "Continue" : <CircleDashed size={20} color="white" className="animate-spin" />}
                </motion.button>
            </motion.div >
        </div >
    );
}