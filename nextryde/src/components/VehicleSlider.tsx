"use client";
import { Bike, Car, CarTaxiFront, ChevronLeft, ChevronRight, Container, Sparkles, Truck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";



const VEHICLE_CATEGORIES = [
    { title: "All Vehicles", desc: "Browse the full fleet", Icon: CarTaxiFront, tag: "Popular" },
    { title: "Bike", desc: "Fast Affordable rides", Icon: Bike, tag: "Eco" },
    { title: "Cars", desc: "Comfortable daily cruisers", Icon: Car, tag: "Popular" },
    { title: "Suvs", desc: "Spacious family rides", Icon: CarTaxiFront, tag: "Trending" },
    { title: "Vans", desc: "Group transport & cargo", Icon: Container, tag: "Popular" },
    { title: "Trucks", desc: "Heavy-duty hauling", Icon: Truck, tag: "Popular" },
]

export default function VehicleSlider() {
    const sliderRef = useRef<HTMLDivElement>(null);
    const [hovered, setHovered] = useState<number | null>(null);

    const scrollSlider = (direction: "left" | "right") => {
        if (!sliderRef.current) return;

        const scrollAmount = 300;

        sliderRef.current.scrollBy({
            left: direction === "right" ? scrollAmount : -scrollAmount,
            behavior: "smooth",
        });
    };

    return (
        <div className="w-full bg-white py-20 px-20 overflow-hidden">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-end justify-between mb-10"
                >
                    <div >
                        <div className="flex items-center mb-3 gap-2">
                            <div className="h-px w-8 bg-zinc-900" />
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Fleet</span>
                        </div>

                        <h2 className="text-3xl sm:text-4xl font-black tracking-tight  text-zinc-900 leading-none">
                            Vehicles  <br />
                            <span className="relative inline-block">Categories
                                <motion.div
                                    initial={{ scaleX: 0 }}
                                    animate={{ scaleX: 1 }}
                                    transition={{ duration: 0.6, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
                                    className="absolute -bottom-1 left-0 right-0 h-0.5 bg-zinc-900 origin-left">

                                </motion.div>
                            </span>
                        </h2>
                        <p className="text-zinc-400 text-sm mt-3 font-medium">
                            Choose your rides that fits your journey
                        </p>
                    </div>
                    {/* Navigation */}
                    <div className="hidden sm:flex items-center gap-2 ">

                        <motion.div
                            initial={{ scale: 0.88 }}
                            whileTap={{ scale: 0.92 }}
                            onClick={() => scrollSlider("left")}
                            className="w-11 h-11 rounded-2xl border border-zinc-200 bg:white flex items-center
                            justify-center hover:bg-zinc-900 hover:border-zinc-900 hover:text-white
                            disabled:opacity-25 disabled:hover:bg-white disabled:hover:text-zinc-900
                            disabled:hover:border-zinc-900 transition-all text-zinc-700 shadow-sm cursor-pointer"
                        >
                            <ChevronLeft size={18} strokeWidth={2.5} />
                        </motion.div>
                        <motion.div
                            initial={{ scale: 0.88 }}
                            whileTap={{ scale: 0.92 }}
                            onClick={() => scrollSlider("right")}
                            className="w-11 h-11 rounded-2xl border border-zinc-200 bg:white flex items-center
                            justify-center hover:bg-zinc-900 hover:border-zinc-900 hover:text-white
                            disabled:opacity-25 disabled:hover:bg-white disabled:hover:text-zinc-900
                            disabled:hover:border-zinc-900 transition-all text-zinc-700 shadow-sm cursor-pointer"
                        >
                            <ChevronRight size={18} strokeWidth={2.5} />
                        </motion.div>
                    </div>
                </motion.div>

                {/* Carousel */}
                <div className="relative">
                    <div
                        ref={sliderRef}
                        className="flex gap-5 pt-8 overflow-x-auto scroll-smooth pb-4 px-1"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        {VEHICLE_CATEGORIES.map((item, index) => {
                            const isHovered = hovered === index
                            return (
                                <motion.div key={index}
                                    initial={{ opacity: 0, y: 28 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.1 + index * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                                    onHoverStart={() => setHovered(index)}
                                    onHoverEnd={() => setHovered(null)}
                                    whileHover={{ y: -8 }}
                                    className="group relative min-w-55 sm:min-w-65 shrink-0 cursor-pointer"

                                >

                                    <motion.div
                                        animate={{
                                            backgroundColor: isHovered ? '#09090b' : '#ffffff',
                                            borderColor: isHovered ? '#09090b' : '#e4e4e7',
                                            boxShadow: isHovered ? '0 24px 56px rgba(0,0,0,0.2)'
                                                : '0 24px 16px rgba(0,0,0,0.06)'
                                        }}
                                        transition={{ duration: 0.25 }}
                                        className="relative rounded-3xl border p-6 sm:p-7 overflow-hidden h-full"
                                    >
                                        <motion.div
                                            animate={{
                                                backgroundColor: isHovered ? 'rgba(255,255,255,0.12)' : '#f4f4f5',
                                                color: isHovered ? '#ffffff' : '#71717a',
                                                borderColor: isHovered ? '#3f3f46' : '#e4e4e7',
                                            }}
                                            className="inline-flex items-center gap-1.5 border text-[9px] font-black
                                            uppercase tracking-[0.18em] px-2.5 py-1.5 rounded-full mb-5 transition-colors"
                                        >
                                            <Sparkles size={8} />
                                            {item.tag}
                                        </motion.div>

                                        <motion.div
                                            animate={{
                                                backgroundColor: isHovered ? 'rgba(255,255,255,0.1)' : '#f4f4f5',
                                                borderColor: isHovered ? '#3f3f46' : '#e4e4e7',
                                            }}
                                            className="w-14 h-14 rounded-2xl border flex items-center justify-center mb-5
                                            transition-color"
                                        >
                                            <motion.div
                                                animate={{ color: isHovered ? '#ffffff' : '#3f3f46' }}
                                                transition={{ duration: 0.2 }}
                                            >
                                                <item.Icon size={24} strokeWidth={1.4} />
                                            </motion.div>
                                        </motion.div>

                                        <motion.h3
                                            animate={{ color: isHovered ? '#ffffff' : '#09090b' }}
                                            transition={{ duration: 0.2 }}
                                            className="text-lg font-black tracking-tight leading-none mb-2"
                                        >
                                            {item.title}
                                        </motion.h3>

                                        <motion.p
                                            animate={{ color: isHovered ? 'rgba(255,255,255,0.5)' : '#a1a1aa' }}
                                            transition={{ duration: 0.2 }}
                                            className="text-xs font-medium leading-relaxed"
                                        >
                                            {item.desc}
                                        </motion.p>

                                    </motion.div>

                                </motion.div>
                            )
                        })
                        }

                    </div>
                </div>
            </div>
        </div>
    );
}