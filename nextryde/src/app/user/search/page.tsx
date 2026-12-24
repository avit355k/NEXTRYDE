"use client";

import dynamic from "next/dynamic";

import { ArrowLeft, MapPin, Navigation, RefreshCcw, SearchIcon, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const SearchMap = dynamic(() => import("@/components/SearchMap"), { ssr: false });

import axios from "axios";
import { IVehicle } from "@/models/vehicle.model";
import { Button } from "@/components/ui/button";
import VehicleCard from "@/components/VehicleCard";


const VEHICLE_META: Record<string, { label: string; icon: string }> = {
  bike: { label: "Bike", icon: "/icons/bike.svg" },
  scooter: { label: "Scooter", icon: " / icons / scooter.svg" },
  auto: { label: "Auto", icon: "/icons/auto.svg" },
  taxi: { label: "Taxi", icon: "/icons/cab.svg" },
  sedan: { label: "Sedan", icon: "/icons/sedan.svg" },
  suv: { label: "SUV/XL", icon: "/icons/suv.svg" },
  parcel: { label: "Parcel", icon: "/icons/parcel.svg" }
};


export default function Search() {
  const router = useRouter();
  const params = useSearchParams();

  const [pickup, setPickUp] = useState(params.get("pickup") || "");
  const [drop, setDrop] = useState(params.get("drop") || "");

  const [km, setKm] = useState<number | undefined>(0);

  const mobile = params.get("mobile") || "";
  const vehicle = params.get("vehicle") || "";

  // Match the parameter names in BookingPage.
  const pickupLat = Number(params.get("pickUpLat"));
  const pickupLon = Number(params.get("pickUpLon"));
  const dropLat = Number(params.get("dropLat"));
  const dropLon = Number(params.get("dropLon"));

  const [vehicles, setVehicles] = useState<IVehicle[]>([]);
  const [loading, setLoading] = useState(false);

  const meta = VEHICLE_META[vehicle] ?? { label: "Vehicle", icon: "", };

  const hasCoordinates = [pickupLat, pickupLon, dropLat, dropLon,].every(Number.isFinite);

  const getNearbyVehicles = async (latitude: number, longitude: number, vehicleType: string) => {
    setLoading(true);
    try {
      const { data } = await axios.get("/api/vehicles/near-by", {
        params: {
          latitude,
          longitude,
          vehicleType,
        },
      });

      setVehicles(data);
      setLoading(false);
      console.log(data);
    } catch (error) {
      console.error("Failed to fetch nearby vehicles:", error);
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getNearbyVehicles(pickupLat, pickupLon, vehicle)
  }, [pickupLat, pickupLon, pickup]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-zinc-100 text-zinc-900">
      {/* Back button */}
      <div className="absolute left-5 top-5 z-50">
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md transition-colors duration-200 hover:bg-gray-100"
          onClick={() => router.push("/")}
          aria-label="Go back"
        >
          <ArrowLeft size={18} />
        </motion.button>
      </div>

      {/* Map */}
      <div className="relative h-[52vh] w-full">
        <SearchMap
          pickup={pickup}
          drop={drop}
          onChange={(p: string, d: string) => {
            setPickUp(p);
            setDrop(d);
          }}
          onDistance={setKm}
        />
      </div>

      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 160, damping: 22 }}
        className="relative z-20 -mt-10 bg-white rounded-t-3xl border-t border-zinc-200 pt-5 pb-20 min-h-[52vh]"
      >
        <div className="px-5 lg:px-8 max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="bg-zinc-50 border border-zinc-200 rounded-2xl overflow-hidden mb-5"
          >
            <div className="flex gap-3 px-4 py-3 border-b border-zinc-100">
              <div className="flex flex-col items-center pt-1.5 shrink-0">
                <div className="w-2.5 h-2.5 rounded-full bg-zinc-900" />
                <div className="w-px flex-1 bg-zinc-300 my-1 min-h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-[10px] uppercase tracking-widest text-zinc-400 ">PickUp</p>
                <p className="text-sm text-zinc-900 font-semibold leading-snug truncate">{pickup || "-"}</p>
              </div>
              <MapPin size={14} className="text-zinc-400 shrink-0 mt-1.5" />
            </div>

            <div className="flex gap-3 px-4 py-3 border-b border-zinc-100">
              <div className="flex flex-col items-center pt-1.5 shrink-0">
                <div className="w-2.5 h-2.5 rounded-full bg-zinc-900" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-[10px] uppercase tracking-widest text-zinc-400 ">Drop</p>
                <p className="text-sm text-zinc-900 font-semibold leading-snug truncate">{drop || "-"}</p>
              </div>
              <Navigation size={14} className="text-zinc-400 shrink-0 mt-1.5" />
            </div>

          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex items-center justify-between mb-4"
          >
            <div>
              <h2 className="text-zinc-900 text-lg font-black tracking-tight">
                {loading
                  ? "Finding Vehicles"
                  : vehicles.length > 0
                    ? "Available"
                    : "No nearby vehile found"}
              </h2>

              {meta && (
                <div className="text-zinc-400 text-xs mt-0.5">
                  {meta.label} rides near your pickup
                </div>
              )}
            </div>

            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div
                  key="searching"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  className="flex items-center gap-2 bg-zinc-100 border border-zinc-200 px-3 py-1.5 rounded-full"
                >
                  <div className="h-3.5 w-3.5 rounded-full border-2 border-zinc-300 animate-spin" />
                  <span className="text-zinc-500 text-xs font-semibold">
                    Searching....
                  </span>
                </motion.div>
              ) : vehicles.length > 0 ? (
                <motion.div
                  key="live"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full"
                >
                  <Zap size={11} className="text-emerald-600 fill-emerald-600" />
                  <span className="text-emerald-700 text-xs font-semibold">
                    Live
                  </span>
                </motion.div>
              ) : null}
            </AnimatePresence>

          </motion.div>

          <AnimatePresence>
            {!loading && vehicles.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-14 text-center"
              >
                <div className="w-20 h-20 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center mb-4">
                  <SearchIcon size={24} className="text-zinc-400" />
                </div>

                <p className="text-zinc-900 font-bold text-base mb-1">
                  Vehicles not found
                </p>

                <p className="text-zinc-400 text-sm max-w-xs leading-relaxed">
                  No {meta.label.toLowerCase()} drivers are available near you right now.
                </p>

                <Button variant="secondary" className="mt-5 px-6 py-2.5"
                  onClick={() => getNearbyVehicles(pickupLat, pickupLon, vehicle)}>
                  <RefreshCcw /> retry search
                </Button>

              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {vehicles.map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              >
                <VehicleCard vehicle={item} distance={km}
                  onBook={() => {
                    const fare =
                      (item.baseFare ?? 0) +
                      ((item.pricePerKM ?? 0) * (km ?? 0));

                    // Store booking information for the checkout page
                    const bookingData = {
                      driverId: item.owner.toString(),
                      vehicleId: item._id.toString(),
                      fare: Math.round(fare),
                      pickupLat,
                      pickupLon,
                      dropLat,
                      dropLon,
                      mobile,
                    };
                    console.log("saving:", bookingData);
                    // Keep sensitive booking data out of the URL
                    sessionStorage.setItem(
                      "nextRydeBooking",
                      JSON.stringify(bookingData)
                    );

                    const url = new URLSearchParams({
                      pickup,
                      drop,
                      vehicle: item.type,
                    });

                    router.push(`/user/checkout?${url.toString()}`);
                  }}
                />
              </motion.div>
            ))}
          </div>

        </div>

      </motion.div>

    </div>
  );
}