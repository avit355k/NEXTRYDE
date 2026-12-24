"use client";

import { IVehicle } from "@/models/vehicle.model";
import { Clock, Gauge, IndianRupee, Star } from "lucide-react";
import { motion } from "motion/react";

const TYPE_CONFIG = {
    bike: { label: "Bike", icon: "/icons/bike.svg" },
    scooter: { label: "Scooter", icon: " / icons / scooter.svg" },
    auto: { label: "Auto", icon: "/icons/auto.svg" },
    taxi: { label: "Taxi", icon: "/icons/cab.svg" },
    sedan: { label: "Sedan", icon: "/icons/sedan.svg" },
    suv: { label: "SUV/XL", icon: "/icons/suv.svg" },
    parcel: { label: "Parcel", icon: "/icons/parcel.svg" }
};

interface VehicleCardProps {
    vehicle: IVehicle;
    distance: number | undefined;
    onBook?: () => void;
}

export default function VehicleCard({ vehicle, distance, onBook }: VehicleCardProps) {

    const { icon, label } = TYPE_CONFIG[vehicle.type];
    let estimated: number = 0;
    if (vehicle.baseFare && vehicle.pricePerKM && distance) {
        estimated = Math.round(vehicle.baseFare + vehicle.pricePerKM * distance);
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -6 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="relative bg-white border border-zinc-200 rounded-3xl overflow-hidden flex flex-col group cursor-default"
            style={{
                boxShadow: "0 2px 16px rgba(0,0,0,0.06)",
            }}
        >
            <div className="relative h-48 bg-zinc-50 flex items-center justify-center overflow-hidden ">
                <div className="absolute inset-0 opacity-[0.04]"
                    style={{
                        backgroundImage:
                            "linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)",
                        backgroundSize: "24px 24px",
                    }}
                />

                <img src={vehicle.imageUrl}
                    alt={vehicle.vehicleModel}
                    className="relative z-10 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    style={{
                        filter: "drop-shadow(0 8px 24px rgba(0,0,0,0.22))",
                    }}
                />

                <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5 bg-zinc-900 text-white text-[10px] 
                                font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-full"
                >
                    <img src={icon} alt="" className="h-3 w-3 brightness-0 invert" />
                    {label}
                </div>

                <div className="absolute bottom-3 left-3 z-20 flex items-center gap-1.5 bg-white border border-zinc-200 text-zinc-700
                        text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-full"
                >
                    <Star size={9} className="fill-zinc-900 text-zinc-900" /> 4.8
                </div>

            </div>

            <div className="h-px bg-zinc-100" />

            <div className="flex flex-col flex-1 p-5 gap-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 ">
                        <h3 className="text-zinc-900 text-base font-black tracking-tight leading-tight truncate">
                            {vehicle.vehicleModel}
                        </h3>
                        <div className="mt-1.5 inline-flex items-center bg-zinc-100 px-2.5 py-1 rounded-lg border border-zinc-200">
                            <span className="text-xs text-zinc-500 font-mono font-black tracking-[0.2em]">
                                {vehicle.number}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center justify-center shrink-0 w-10 h-10 rounded-2xl bg-zinc-100 border border-zinc-200">
                        <img src={icon} alt="" className="w-full h-full object-contain p-1 invert-0" />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-zinc-50 border border-zinc-100 rounded-2xl px-3.5 py-3">
                        <div className="flex items-center gap-1.5 mb-1">
                            <Gauge size={12} className="text-zinc-400" />
                            <p className="text-zinc-400 text-[9px] uppercase tracking-widest font-bold">per KM</p>
                        </div>
                        <p className="text-zinc-900 text-sm flex items-center font-black">
                            <IndianRupee size={12} />{vehicle.pricePerKM}
                        </p>
                    </div>

                    <div className="bg-zinc-50 border border-zinc-100 rounded-2xl px-3.5 py-3">
                        <div className="flex items-center gap-1.5 mb-1">
                            <Clock size={12} className="text-zinc-400" />
                            <p className="text-zinc-400 text-[9px] uppercase tracking-widest font-bold">Waiting</p>
                        </div>
                        <div className="text-zinc-900 text-sm flex items-center font-black">
                            <IndianRupee size={12} />{vehicle.waitingCharge}
                            <span>/min</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-end justify-between gap-4 pt-3 border-t border-zinc-100">
                    <div className="min-w-0">
                        <p className="text-zinc-900 text-sm flex items-center font-black mb-0.5">
                            Est. Fare
                        </p>

                        <motion.div
                            key={estimated}
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35 }}
                            className="flex items-baseline gap-0.5"
                        >
                            <IndianRupee size={12} />
                            <span className="text-zinc-900 text-3xl font-black tracking-tight leading-none">
                                {estimated}
                            </span>
                        </motion.div>
                    </div>

                    <motion.button
                        whileTap={{ scale: 0.92 }}
                        whileHover={{ scale: 1.04 }}
                        className="flex shrink-0 items-center justify-center gap-2 bg-zinc-900 hover:bg-black text-white text-sm font-black px-6 py-3 rounded-2xl transition-colors shadow-md"
                        onClick={onBook}
                    >
                        Book
                    </motion.button>
                </div>


            </div>
        </motion.div >
    );
}