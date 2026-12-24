"use client";

import { Bike, CarIcon, Clock, IndianRupee, MessageCircle, Phone, Truck, User } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import RideChat from "./RideChat";
import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";


export default function PanelContent({ isActive, displayDistance, displayEta, cfg, status, booking, paymentStatus, canChat, chatOpen, onChatToogle }: any) {

    const { userData } = useSelector((state: RootState) => state.user);

    const currentRole = userData?._id === booking?.driver?._id ? "driver" : "user";

    const contactMobileNumber =
        currentRole === "driver"
            ? booking?.userMobileNumber
            : booking?.driverMobileNumber;

    const getVehicleIcon = (vehicleType?: string) => {
        switch (vehicleType?.toLocaleLowerCase()) {
            case 'bike':
                return <Bike size={18} className=" text-white" />;
            case 'auto':
                return <CarIcon size={18} className=" text-white" />;
            case 'truck':
                return <Truck size={18} className=" text-white" />;
            case 'loading':
            case 'car':
            default:
                return <CarIcon size={18} className=" text-white" />;
        };
    }

    return (
        <div className="flex flex-col pt-5 pb-4 gap-3">
            {isActive && (
                <div className="mx-5 lg:mx-6 grid grid-cols-2 gap-2 ">
                    <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-4 flex items-center gap-3">
                        <div className='w-9 h-9 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0'>
                            <Clock size={16} className="text-zinc-600" />
                        </div>
                        <div>
                            <p className="text-[10px] text-zinc-400 uppercase tracking-wider font-semibold">ETA</p>
                            <p className="text-lg font-black text-zinc-900 leading-none mt-0.5">
                                {Math.round(displayEta / 60)}
                                <span className="text-xs font-normal text-zinc-400 ml-0.5">
                                    min
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="bg-zinc-950 rounded-2xl p-4 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                            <IndianRupee size={16} className="text-white" />
                        </div>
                        <div >
                            <p className="text-[10px] text-zinc-400 uppercase tracking-wider font-semibold">Fare.</p>
                            <p className="text-lg font-black text-white leading-none mt-0.5">{booking?.fare || 0}</p>
                        </div>
                    </div>
                </div>
            )}

            {(currentRole === "driver" ? booking?.user : booking?.driver) && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, duration: 0.4 }}
                    className="mx-5 lg:mx-6"
                >
                    <div className="bg-zinc-950 border border-zinc-100 rounded-2xl p-4 flex items-center gap-4">
                        <div className="relative shrink-0">
                            <div className="w-14 h-14 flex items-center justify-center bg-zinc-800 rounded-xl">
                                <User size={26} className="text-zinc-300" />
                            </div>

                            <div className="absolute -bottom-1 -right-1 bg-emerald-400 w-4 h-4 rounded-full border-2 border-zinc-950" />
                        </div>

                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 ">
                                <p className="text-white font-bold text-base capitalize truncate ">
                                    {currentRole === "driver"
                                        ? booking?.user?.name || "Customer"
                                        : booking?.driver?.name || "Driver"
                                    }
                                </p>
                                <div className="flex items-center gap-1 bg-white/10 px-2 py-1 shrink-0 rounded-full">
                                    <IndianRupee size={10} className="text-amber-400" />
                                    <span className="text-white text-xs font-semibold">{booking?.fare}</span>
                                </div>
                            </div>
                            {booking?.paymentStatus && (
                                <div className="flex items-center gap-2 mt-1.5">
                                    <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${paymentStatus.cls}`}>
                                        {paymentStatus.label}
                                    </span>
                                </div>
                            )}

                        </div>
                    </div>


                    {isActive && (
                        <div className="flex gap-2 mt-2">
                            {contactMobileNumber && (
                                <a
                                    href={`tel:${contactMobileNumber}`}
                                    className={`flex items-center justify-center gap-2 bg-zinc-100 hover:bg-zinc-200
                                     active:scale-[0.97] transition-all text-zinc-900 py-3
                                    rounded-xl text-sm font-semibold ${canChat ? "flex-1" : "w-full"}`}
                                >
                                    <Phone size={15} />
                                    Call
                                </a>
                            )}

                            {canChat && (
                                <button
                                    onClick={onChatToogle}
                                    className={`flex-1 flex items-center justify-center gap-2 
                         active:scale-[0.97] transition-all py-3 text-sm font-semibold rounded-xl
                         ${chatOpen ? "bg-zinc-200 text-zinc-900" : "bg-zinc-900 hover:bg-zinc-800 text-white"}`}
                                >
                                    <MessageCircle size={15} />
                                    {chatOpen ? "Close Chat" : "Message"}
                                </button>
                            )}
                        </div>
                    )}

                </motion.div>
            )}

            <AnimatePresence>
                {chatOpen && canChat && (
                    <motion.div
                        key="chat"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        className="mx-5 lg:mx-6 overflow-hidden"
                    >
                        <div className="rounded-2xl overflow-hidden border border-zinc-100 bg-white/95 h-115 backdrop-blur-sm">
                            <RideChat
                                currentRole={currentRole}
                                bookingId={booking._id}
                                userName={booking.user?.name || "Customer"}
                                driverName={booking.driver?.name || "Driver"}
                            />
                        </div>

                    </motion.div>
                )}
            </AnimatePresence>

            {booking?.vehicle && (
                <div className="mx-5 lg:mx-6">
                    <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-4 flex items-center gap-2">
                        <div className="w-11 h-11 rounded-xl bg-zinc-900 flex items-center justify-center shrink-0">
                            {getVehicleIcon(booking.vehicle.type)}
                        </div>

                        <div className="flex-1 min-w-0">
                            <p className="text-[10px] text-zinc-400 uppercase tracking-wider font-semibold">your vehicle</p>
                            <p className="text-sm font-bold text-zinc-900 truncate">
                                {booking.vehicle?.vehicleModel}
                            </p>
                        </div>

                        <div className="shrink-0 bg-zinc-900 px-3 py-1.5 rounded-lg">
                            <p className="text-sm font-bold text-white">
                                {booking.vehicle?.number}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <div className="mx-5 lg:mx-6">
                <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-4">
                    {/* Pick Up Row */}
                    <div className="flex gap-3">
                        <div className="flex flex-col items-center shrink-0">
                            <div className="w-3 h-3 mt-1 rounded-full bg-zinc-900 border-2 border-white shadow-sm shrink-0" />
                            <div className="w-px flex-1 bg-zinc-300 my-1 min-h-6" />
                        </div>

                        <div className="flex-1 min-w-0 pb-4">
                            <p className="text-sm font-bold text-zinc-900 leading-tight">Pick Up</p>
                            <p className="text-sm text-zinc-600 mt-0.5">{booking?.pickupAddress}</p>
                        </div>
                    </div>

                    {/* Drop Row */}
                    <div className="flex gap-3">
                        <div className="flex flex-col items-center shrink-0">
                            <div className="w-3 h-3 mt-1 rounded-full bg-zinc-900 border-2 border-white shadow-sm shrink-0" />
                        </div>

                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-zinc-900 leading-tight">Drop</p>
                            <p className="text-sm text-zinc-600 mt-0.5">{booking?.dropAddress}</p>
                        </div>
                    </div>
                </div>
            </div>

        </div>
    );
}