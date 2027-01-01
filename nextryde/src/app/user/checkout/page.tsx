"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { AnimatePresence, motion } from "motion/react";

import { Button } from '@/components/ui/button';
import { getSocket } from '@/lib/socket';
import { IBooking } from '@/models/booking.model';

import { Banknote, CheckCircle, CheckCircle2, Clock, CreditCard, IndianRupee, Loader2, MapPin, Navigation, Shield, Wallet, XCircle } from 'lucide-react';


const VEHICLE_META: Record<string, { label: string; icon: string }> = {
    bike: { label: "Bike", icon: "/icons/bike.svg" },
    scooter: { label: "Scooter", icon: " / icons / scooter.svg" },
    auto: { label: "Auto", icon: "/icons/auto.svg" },
    taxi: { label: "Taxi", icon: "/icons/cab.svg" },
    sedan: { label: "Sedan", icon: "/icons/sedan.svg" },
    suv: { label: "SUV/XL", icon: "/icons/suv.svg" },
    parcel: { label: "Parcel", icon: "/icons/parcel.svg" }
};

interface IBookingData {
    driverId: string;
    vehicleId: string;
    fare: number;
    pickupLat: number;
    pickupLon: number;
    dropLat: number;
    dropLon: number;
    mobile: string;
};

type Status = "idle" | "requested" | "awaiting_payment" | "confirmed" | "started" | "payment" | "completed" | "cancelled" | "rejected" | "expired";

type PaymentMethod = "cash" | "online";

export default function checkout() {
    const router = useRouter();
    const params = useSearchParams();

    const [pickup, setPickUp] = useState(params.get("pickup") || "");
    const [drop, setDrop] = useState(params.get("drop") || "");
    const vehicle = params.get("vehicle") || "";

    const [bookingData, setBookingData] = useState<IBookingData | null>(null);
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
    const [bookings, setBookings] = useState<IBooking | null>(null);
    const [status, setStatus] = useState<Status>("idle");

    const [km, setKm] = useState<number | undefined>(0);

    const driver = bookingData?.driverId || "";
    const fare = bookingData?.fare ?? 0;

    const pickupLat = bookingData?.pickupLat;
    const pickupLon = bookingData?.pickupLon;
    const dropLat = bookingData?.dropLat;
    const dropLon = bookingData?.dropLon;
    const mobile = bookingData?.mobile || "";

    const { icon, label } = VEHICLE_META[vehicle] ?? { label: "Vehicle", icon: "", };

    useEffect(() => {
        const storedData = sessionStorage.getItem("nextRydeBooking");

        if (storedData) {
            try {
                setBookingData(JSON.parse(storedData));
            } catch (error) {
                console.error("Invalid booking data:", error);
            }
        }
    }, []);

    const applyStatus = (next: Status) => {
        setStatus((prev) => (next === "awaiting_payment" && prev === "payment" ? prev : next));
    };

    //active booking
    const fetchActiveBooking = async () => {
        try {
            const { data } = await axios.get("/api/booking/active");

            if (data.booking) {
                setBookings(data.booking);
                setStatus(data.booking.bookingStatus || data.booking);
                console.log("Active booking:", data.booking);
            } else {
                setBookings(null);
                setStatus("idle");
                console.log("No active booking");
            }
        } catch (error: any) {
            console.error(
                error.response?.data?.message || error.message
            );
        }
    };

    //Reload the booking on socket events
    useEffect(() => {
        const socket = getSocket();
        const events = ["accept-booking", "reject-booking", "connect"];

        events.forEach((e) => socket.on(e, fetchActiveBooking));
        fetchActiveBooking(); // load once when the page opens

        return () => {
            events.forEach((e) => socket.off(e, fetchActiveBooking));
        };
    }, []);

    useEffect(() => {
        if (status !== "awaiting_payment") return;

        const t = setTimeout(() => {
            setStatus("payment");
        }, 2000);

        return () => { clearTimeout(t) };
    }, [status]);


    //request booking
    const requestBooking = async () => {
        try {
            const payload = {
                driverId: bookingData?.driverId,
                vehicleId: bookingData?.vehicleId,
                pickupAddress: pickup,
                dropAddress: drop,
                pickupLocation: { type: "Point", coordinates: [bookingData?.pickupLon, bookingData?.pickupLat] },
                dropLocation: { type: "Point", coordinates: [bookingData?.dropLon, bookingData?.dropLat] },
                fare: bookingData?.fare,
                mobileNumber: bookingData?.mobile,
            };

            const { data } = await axios.post("/api/booking/create", payload);

            console.log("Booking response:", data);
            setBookings(data.booking);
            setStatus(data.booking.bookingStatus || "requested");

            if (!data.existing) {
                getSocket().emit("new-booking", { to: data.booking.driver, bookingId: data.booking._id });
            }

        } catch (error: any) {
            console.error(error.response?.data?.message || error.message);
        }
    }

    //const handle cancel request
    const cancelBooking = async (id: string) => {
        try {
            const { data } = await axios.post(
                `/api/booking/${id}/cancel`
            );
            if (!data.success) return;

            getSocket().emit("cancel-booking", { to: data.booking.driver, bookingId: id });
            setStatus("idle");
            setBookings(null);
            console.log(data);

            // window.location.reload();
        } catch (error: any) {
            console.error(
                error.response?.data?.message || error.message
            );
        }
    };

    //load razorpay script
    const loadRazorpayScript = (): Promise<boolean> => {
        return new Promise((resolve) => {
            if (typeof window === "undefined") {
                resolve(false);
                return;
            }

            if ((window as any).Razorpay) {
                resolve(true);
                return;
            }

            const script = document.createElement("script");

            script.src = "https://checkout.razorpay.com/v1/checkout.js";

            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);

            document.body.appendChild(script);
        });
    };

    //notify driver about confirmed booking
    const notifyConfirmed = () => {
        const driver: any = bookings?.driver; // may be an id or a populated object
        getSocket().emit("confirm-booking", { to: driver?._id || driver, bookingId: bookings?._id });
    };

    //handle confirm payment
    const handleConfirmPayment = async () => {
        if (!bookings || !paymentMethod) return;

        try {
            if (paymentMethod === "online") {
                const razorpayLoaded = await loadRazorpayScript();

                if (!razorpayLoaded) {
                    alert("Unable to load Razorpay. Please try again.");
                    return;
                }

                const { data } = await axios.post("/api/payment/create", {
                    bookingId: bookings._id,
                });

                const paymentObject = new (window as any).Razorpay({
                    key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                    amount: data.amount,
                    currency: "INR",
                    name: "NextRyde",
                    description: "Vehicle Booking Payment",
                    order_id: data.orderId,

                    handler: async (response: any) => {
                        try {
                            const { data: verifyData } = await axios.post(
                                "/api/payment/verify",
                                {
                                    bookingId: bookings._id,
                                    ...response,
                                }
                            );

                            if (verifyData.success) {
                                notifyConfirmed();
                                setStatus("confirmed");
                                window.location.href = `/user/ride/${bookings._id}`;
                                // router.push(`/user/ride/${bookings._id}`);
                            }
                        } catch (error: any) {
                            console.error(
                                "Payment verification error:",
                                error.response?.data || error
                            );

                            alert(
                                error.response?.data?.message ||
                                "Payment verification failed. Please contact support."
                            );
                        }
                    },
                });

                paymentObject.on("payment.failed", (response: any) => {
                    console.error("Payment failed:", response.error);

                    alert(
                        response.error?.description ||
                        "Payment failed. Please try again."
                    );
                });

                paymentObject.open();

                return;
            }

            // Cash payment
            const { data } = await axios.post(
                `/api/booking/${bookings._id}/confirm`
            );

            if (data.success) {
                notifyConfirmed();
                setStatus("confirmed");
                // router.push(`/user/ride/${bookings._id}`);
                window.location.href = `/user/ride/${bookings._id}`;
            }

        } catch (error: any) {
            console.error(
                "Confirm payment error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                "Unable to confirm booking"
            );
        }
    };

    //accept-reject booking socket

    // useEffect(() => {
    //     const socket = getSocket();
    //     socket.on("accept-booking", (data) => {
    //         console.log("Booking accepted by driver:", data);

    //         setStatus((prev) => {
    //             const alreadyExists = prev === data.bookingStatus;

    //             if (alreadyExists) return prev;
    //             return data.bookingStatus;
    //         });
    //     });

    //     socket.on("reject-booking", (data) => {
    //         console.log("Booking rejected by driver:", data);

    //         setStatus((prev) => {
    //             const alreadyExists = prev === data.bookingStatus;

    //             if (alreadyExists) return prev;
    //             return data.bookingStatus;
    //         });
    //     });
    //     return () => {
    //         socket.off("accept-booking")
    //         socket.off("reject-booking")
    //     }
    // }, []);

    return (
        <div className="min-h-screen bg-zinc-100 px-4 py-12">
            <div className="relative max-w-6xl mx-auto z-10">
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.10 }}
                    className='mb-10'
                >
                    <div className='flex items-center gap-2 mb-2'>
                        <div className='h-px w-8 bg-zinc-900' />
                        <span className='text-[10px] font-black uppercase tracking-[0.2em]'>Booking</span>
                    </div>
                    <h1 className='text-4xl tracking-tight font-black'>Check Out</h1>
                    <p className='text-zinc-400 text-sm mt-1.5 font-medium'>
                        Review your ride and confirm
                    </p>
                </motion.div>

                <div className='grid lg:grid-cols-2 gap-2'>
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.08, duration: 0.5 }}
                        className='bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-md'
                    >
                        <div className='h-1 bg-zinc-900 ' />

                        <div className='p-8 sm:p-10'>

                            <div className='flex items-center justify-between mb-8 '>
                                <div>
                                    <div className='text-[10px] font-black uppercase tracking-[0.2em]'>Selected Vehicle</div>
                                    <div className='text-3xl font-black tracking-tight text-zinc-900'>{vehicle}</div>
                                </div>
                                <div className='w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center shadow-lg'>
                                    <img src={icon} alt={label} className="w-10 h-10 object-contain invert" />
                                </div>
                            </div>

                            <div className='bg-zinc-50 border border-zinc-200 rounded-2xl overflow-hidden mb-8'>
                                <div className='flex gap-4 px-4 py-4 border-b border-zinc-100'>
                                    <div className='flex flex-col items-center shrink-0 pt-0.5' >
                                        <div className='w-3 h-3 rounded-full bg-zinc-900 border-2 border-white ring ring-zinc-300' />
                                        <div className='w-px flex-1 bg-zinc-300 my-1' style={{ minHeight: 12 }} />
                                    </div>

                                    <div className='flex-1 min-w-0'>
                                        <div className='text-[9px] font-black uppercase tracking-[0.18em]'>
                                            Pickup
                                        </div>
                                        <div className='font-semibold text-sm text-zinc-900 leading-snug truncate'>
                                            {pickup}
                                        </div>
                                    </div>
                                    <MapPin size={14} className='flex shrink-0 text-zinc-400 mt-1' />
                                </div>

                                <div className='flex gap-4 px-4 py-4 border-b border-zinc-100'>
                                    <div className='flex flex-col items-center shrink-0 pt-0.5' >
                                        <div className='w-3 h-3 rounded-full bg-zinc-900 border-2 border-white ring ring-zinc-300' />
                                        <div className='w-px flex-1 bg-zinc-300 my-1' style={{ minHeight: 12 }} />
                                    </div>

                                    <div className='flex-1 min-w-0'>
                                        <div className='text-[9px] font-black uppercase tracking-[0.18em]'>
                                            Drop
                                        </div>
                                        <div className='font-semibold text-sm text-zinc-900 leading-snug truncate'>
                                            {drop}
                                        </div>
                                    </div>
                                    <Navigation size={14} className='flex shrink-0 text-zinc-400 mt-1' />
                                </div>
                            </div>

                            <div className='flex items-end justify-between pt-6 border-t border-zinc-100'>
                                <div>
                                    <p className='text-[9px] font-black uppercase tracking-[0.18em]'>Total Fare</p>
                                    <p className='font-medium text-sm text-zinc-400'>includes base+distance+waiting charges</p>
                                </div>

                                <motion.div
                                    initial={{ scale: 0.8, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                                    className='flex items-baseline gap-1'
                                >
                                    <span className='text-zinc-400 text-lg font-black'>
                                        <IndianRupee size={12} />
                                    </span>
                                    <span className='text-zinc-900 text-3xl font-black tracking-tight leading-none'>
                                        {fare}
                                    </span>
                                </motion.div>
                            </div>

                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.08, duration: 0.5 }}
                        className='bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-md flex flex-col'
                    >
                        <div className='h-1 bg-zinc-900' />
                        <div className='flex-1  p-8 sm:p-10 flex flex-col'>
                            <AnimatePresence mode="wait">
                                {(status === "idle" || status === "rejected") && (
                                    <motion.div
                                        key="idle"
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -12 }}
                                        transition={{ duration: 0.3 }}
                                        className=' flex flex-col flex-1 justify-between'
                                    >
                                        <div>
                                            <p className='text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-1'>
                                                Ready to Go?
                                            </p>
                                            <h3 className='text-zinc-900 text-2xl mb-6 font-black'>confirm your ride</h3>

                                            <div className='bg-zinc-50 border border-zinc-100 rounded-2xl p-5 space-y-5'>
                                                {
                                                    [{ icon: <Clock size={14} />, text: "Driver will respond within 2 minutes" },
                                                    { icon: <Shield size={14} />, text: "verified & insured drivers only" },
                                                    { icon: <CreditCard size={14} />, text: "pay after driver accepts" }
                                                    ].map((item, i) => (
                                                        <div key={i} className='flex items-center gap-2'>
                                                            <div className='w-7 h-7 rounded-2xl bg-zinc-200 flex items-center justify-center
                                                            text-zinc-600 shrink-0'>
                                                                {item.icon}
                                                            </div>
                                                            <p className='text-zinc-500 text-xs font-medium'>{item.text}</p>
                                                        </div>
                                                    ))
                                                }
                                            </div>

                                            <motion.button
                                                whileTap={{ scale: 0.92 }}
                                                whileHover={{ scale: 1.04 }}
                                                onClick={requestBooking}
                                                className="w-full h-14 mt-5 flex items-center justify-center gap-2 bg-zinc-900 hover:bg-black disabled:opacity-0 text-white 
                                                text-sm font-black px-6 py-3 rounded-2xl transition-colors shadow-md"
                                            >
                                                Request Ride
                                            </motion.button>
                                        </div>
                                    </motion.div>
                                )}

                                {status === "requested" && (
                                    <motion.div
                                        key="requested"
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -12 }}
                                        transition={{ duration: 0.3 }}
                                        className=' flex flex-col flex-1 justify-between'
                                    >
                                        <div className='relative w-20 h-20 rounded-full bg-zinc-100 border-2 
                                        border-zinc-200 flex items-center justify-center'>
                                            <Loader2 size={18} className='text-zinc-900 animate-spin' />
                                        </div>

                                        <div>
                                            <h3 className='text-zinc-900 text-2xl mb-6 font-black'>Finding your drive</h3>
                                            <p className='text-sm text-zinc-500 font-medium'>Waiting for drive to accept...</p>
                                        </div>

                                        <motion.button
                                            whileTap={{ scale: 0.92 }}
                                            whileHover={{ scale: 1.04 }}
                                            onClick={() => bookings?._id && cancelBooking(bookings._id.toString())}
                                            className="w-full h-14 mt-5 flex items-center justify-center gap-2 bg-zinc-900 hover:bg-black disabled:opacity-0 text-white 
                                                text-sm font-black px-6 py-3 rounded-2xl transition-colors shadow-md"
                                        >
                                            <XCircle size={13} /> Cancel Request
                                        </motion.button>
                                    </motion.div>
                                )}

                                {status === "awaiting_payment" && (
                                    <motion.div
                                        key="awaiting_payment"
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -12 }}
                                        transition={{ duration: 0.3 }}
                                        className=' flex flex-col flex-1 items-center justify-center'
                                    >
                                        <div className='relative w-20 h-20 rounded-full bg-zinc-100 border-2 
                                        border-zinc-200 flex items-center justify-center'>
                                            <CheckCircle size={36} className='text-emerald-600' />
                                        </div>

                                        <div>
                                            <h3 className='text-zinc-900 text-2xl mb-6 font-black'>Driver Accepted</h3>
                                            <p className='text-sm text-zinc-500 font-medium'>Preparing payment options...</p>
                                        </div>

                                        <div className='w-48 h-1.5 bg-zinc-100 rounded-full overflow-hidden'>
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: "100%" }}
                                                transition={{ duration: 2 }}
                                                className=' h-full bg-zinc-900 rounded-full'>

                                            </motion.div>
                                        </div>
                                    </motion.div>
                                )}

                                {status === "payment" && (
                                    <motion.div
                                        key="payment"
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -12 }}
                                        transition={{ duration: 0.3 }}
                                        className=' flex flex-col flex-1 gap-6'
                                    >
                                        <div>
                                            <p className='text-[10px] uppercase text-zinc-500 text-2xl mb-1 font-black tracking-[0.18em]'>
                                                Almost there
                                            </p>
                                            <h3 className='text-2xl text-zinc-900 font-bold'>
                                                Select payment method...
                                            </h3>
                                        </div>
                                        <div className='space-y-3'>
                                            {[
                                                {
                                                    id: "cash" as const,
                                                    Icon: Banknote,
                                                    title: "Cash",
                                                    sub: "Pay driver after ride",
                                                },
                                                {
                                                    id: "online" as const,
                                                    Icon: Wallet,
                                                    title: "Online Payment",
                                                    sub: "UPI · CARD · NETBANKING",
                                                },
                                            ].map((item) => {
                                                const active = paymentMethod === item.id;

                                                return (
                                                    <motion.div
                                                        key={item.id}
                                                        whileTap={{ scale: 0.92 }}
                                                        onClick={() => setPaymentMethod(item.id)}
                                                        className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all duration-200
                                                                ${active
                                                                ? "bg-zinc-900 border-zinc-900"
                                                                : "bg-zinc-50 border-zinc-50 hover:border-zinc-400"
                                                            }`}
                                                    >
                                                        <div className={`flex shrink-0 transition-colors 
                                                            ${active ? "bg-white/10" : "bg-zinc-200"}`}
                                                        >
                                                            <item.Icon
                                                                size={18}
                                                                className={active ? "text-white" : "text-zinc-600"}
                                                            />
                                                        </div>

                                                        <div className="flex-1 min-w-0">
                                                            <p className={`text-sm font-bold ${active ? "text-white" : "text-zinc-900"
                                                                }`}>
                                                                {item.title}
                                                            </p>

                                                            <p className="text-xs font-medium text-zinc-400">
                                                                {item.sub}
                                                            </p>
                                                        </div>

                                                        {active && (
                                                            <CheckCircle2 size={18} className="text-white" />
                                                        )}
                                                    </motion.div>
                                                );
                                            })}
                                        </div>

                                        <motion.button
                                            whileTap={{ scale: 0.92 }}
                                            onClick={handleConfirmPayment}
                                            whileHover={paymentMethod ? { scale: 0.92 } : {}}
                                            disabled={!paymentMethod}
                                            className="w-full h-14 mt-5 flex items-center justify-center gap-2 bg-zinc-900 hover:bg-black disabled:opacity-0 text-white 
                                                text-sm font-black px-6 py-3 rounded-2xl transition-colors shadow-md"
                                        >
                                            {paymentMethod === "cash" ? (
                                                <>
                                                    <Banknote size={18} />
                                                    <span>Confirm cash ride</span>
                                                </>
                                            ) : (
                                                <>
                                                    <CreditCard size={18} />
                                                    <span>Proceed to payment</span>
                                                </>
                                            )}
                                        </motion.button>
                                    </motion.div>
                                )}


                                {status === "confirmed" && (
                                    <motion.div
                                        key="confirmed"
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -12 }}
                                        transition={{ duration: 0.3 }}
                                        className="flex flex-col flex-1 gap-6 text-center items-center justify-center"
                                    >
                                        <motion.div
                                            initial={{ scale: 0, rotate: -20 }}
                                            animate={{ scale: 1, rotate: 0 }}
                                            transition={{
                                                type: "spring",
                                                stiffness: 240,
                                                damping: 14,
                                                delay: 0.1
                                            }}
                                            className="relative"
                                        >
                                            <div className="w-24 h-24 rounded-full bg-zinc-100 border-2 border-zinc-200 flex items-center justify-center">
                                                <CheckCircle size={44} className="text-zinc-900" />
                                            </div>

                                            {[0, 1].map((i) => (
                                                <motion.div
                                                    key={i}
                                                    initial={{ scale: 1, opacity: 0.5 }}
                                                    animate={{
                                                        scale: 2.2 + i * 0.6,
                                                        opacity: 0
                                                    }}
                                                    transition={{
                                                        duration: 0.9,
                                                        delay: 0.2 + i * 0.15
                                                    }}
                                                    className="absolute inset-0 rounded-full border-2 border-zinc-900"
                                                />
                                            ))}
                                        </motion.div>

                                        <div>
                                            <motion.h3
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: 0.3 }}
                                                className="text-2xl font-black text-zinc-900 mb-1"
                                            >
                                                Ride Confirmed
                                            </motion.h3>

                                            <motion.p
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                transition={{ delay: 0.4 }}
                                                className="text-sm font-medium text-zinc-400 max-w-xs"
                                            >
                                                Your driver is on the way. Track your ride live from the ride screen.
                                            </motion.p>
                                        </div>



                                        <Button
                                            className="bg-zinc-900 hover:bg-black text-white font-black"
                                            onClick={() => {
                                                window.location.href = `/user/ride/${bookings?._id}`;
                                            }}
                                            disabled={!bookings?._id}
                                        >
                                            Track your ride
                                        </Button>
                                    </motion.div>
                                )}

                            </AnimatePresence>
                        </div>


                    </motion.div>

                </div>
            </div >
        </div >
    );
}