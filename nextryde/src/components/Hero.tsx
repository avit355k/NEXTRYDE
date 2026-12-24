"use client";

import { RootState } from "@/redux/store";
import { Bike, Bus, Car, CarTaxiFront } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSelector } from "react-redux";


export default function Hero({ onAuthRequired }: { onAuthRequired: () => void }) {
    const { userData } = useSelector((state: RootState) => state.user)
    const router = useRouter();

    return (
        <div className="relative min-h-screen w-full overflow-hidden">
            <div className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: "url('/hero.avif')" }}
            />
            <div className="absolute inset-0 bg-black/60" />

            <div className="relative z-10 min-h-screen flex flex-col items-center justify-center text-center pt-20">

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className="text-white text-4xl font-extrabold sm:text-5xl md:text-6xl lg:text-7xl"
                >
                    Book a ride with Nextryde and experience the future of transportation.
                </motion.div>

                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6, ease: "easeOut" }}
                    className="text-stone-300 max-w-xl  mt-4"
                >
                    Fair ridesfor the price you both agree on
                </motion.p>

                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mt-8 flex gap-8 text-zinc-300"
                >
                    <Bike size={30} />
                    <Car size={30} />
                    <CarTaxiFront size={30} />
                    <Bus size={30} />
                </motion.div>

                <motion.button
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        delay: 0.9,
                        duration: 0.7,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{
                        scale: 1.05,
                        y: -2,
                        transition: {
                            duration: 0.2,
                            ease: "easeOut",
                        },
                    }}
                    whileTap={{
                        scale: 0.97,
                    }}
                    className="mt-12 px-10 py-4 bg-white text-primary rounded-full hover:bg-accent transition-colors 
                    font-semibold shadow-xl"
                    onClick={() => { !userData ? onAuthRequired() : router.push("/user/booking") }}
                >
                    Book Now
                </motion.button>
            </div>
        </div>

    );
}