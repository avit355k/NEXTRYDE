//driver ui for active ride
"use client";

import axios from "axios";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { OTPInput, SlotProps } from "input-otp";

import { useEffect, useState } from "react";

import { BookingStatus, IBooking, PaymentStatus } from "@/models/booking.model";
import { CircleDashed, MapPin, Navigation, Zap } from "lucide-react";
import PanelContent from "@/components/PanelContent";
import { getSocket } from "@/lib/socket";
import { Button } from "@/components/ui/button";
import CompletedUi from "@/components/CompletedUi";

import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";

const LiveRideMap = dynamic(
    () => import("@/components/LiveRideMap"),
    {
        ssr: false,
        loading: () => (
            <div className="h-full w-full bg-zinc-100 flex items-center justify-center">
                Loading map...
            </div>
        ),
    }
);

const MAP_STATUS: Record<BookingStatus, "arriving" | "ongoing" | "completed"> = {
    requested: "arriving",
    awaiting_payment: "arriving",
    confirmed: "arriving",
    started: "ongoing",
    completed: "completed",
    rejected: "completed",
    cancelled: "completed",
    expired: "completed",
    idle: "arriving",
}

const STATUS_LABEL: Record<BookingStatus, { label: string; sublabel: string; dot: string }> = {
    requested: { label: "Awaiting Confirmation", sublabel: "Booking is being processed", dot: "bg-amber-400" },
    awaiting_payment: { label: "Payment Pending", sublabel: "Please complete the payment", dot: "bg-purple-400" },
    confirmed: { label: "Heading to Pickup", sublabel: "Ride has been confirmed", dot: "bg-blue-400" },
    started: { label: "Ongoing Ride", sublabel: "Ride is in progress", dot: "bg-emerald-400" },
    completed: { label: "Ride Completed", sublabel: "Ride has been completed", dot: "bg-zinc-400" },
    rejected: { label: "Ride Rejected", sublabel: "Ride has been rejected", dot: "bg-red-400" },
    cancelled: { label: "Ride Cancelled", sublabel: "Ride has been cancelled", dot: "bg-red-400" },
    expired: { label: "Ride Expired", sublabel: "Ride has expired", dot: "bg-orange-400" },
    idle: { label: "Confirmation Pending", sublabel: "No active booking", dot: "bg-gray-400" },
}


const PAYMENT_BADGE: Record<PaymentStatus, { label: string; cls: string }> = {
    pending: { label: "Pending", cls: "bg-amber-100 text-amber-700" },
    paid: { label: "Paid", cls: "bg-emerald-100 text-emerald-700" },
    cash: { label: "Cash", cls: "bg-blue-100 text-blue-700" },
    failed: { label: "Failed", cls: "bg-red-100 text-red-700" },
}
export default function Page() {
    const [booking, setBooking] = useState<IBooking | null>(null);
    const [loading, setLoading] = useState(false);

    const [diverPos, setDriverPos] = useState<[number, number] | null>();
    const [pickUpPos, setPickUpPos] = useState<[number, number] | null>();
    const [dropPos, setDropPos] = useState<[number, number] | null>();

    const [distanceToPickUp, setDistanceToPickUp] = useState(0);
    const [distanceToDrop, setDistanceToDrop] = useState(0);
    const [etaToPickUp, setEtaToPickUp] = useState(0);
    const [etaToDrop, setEtaToDrop] = useState(0);

    const [status, setStatus] = useState<BookingStatus>("confirmed");
    const [chatOpen, setChatOpen] = useState(false);
    const [expanded, setExpanded] = useState(false);
    // PickUP OTP
    const [pickupOtpMode, setPickupOtpMode] = useState(false);
    const [pickupOtp, setPickupOtp] = useState("");
    const [loadingPickupOtp, setLoadingPickupOtp] = useState(false);
    const [pickupOtpVerified, setPickupOtpVerified] = useState(false);
    const [pickupOtpError, setPickupOtpError] = useState("");
    // DROP OTP
    const [dropOtpMode, setDropOtpMode] = useState(false);
    const [dropOtp, setDropOtp] = useState("");
    const [loadingDropOtp, setLoadingDropOtp] = useState(false);
    const [dropOtpVerified, setDropOtpVerified] = useState(false);
    const [dropOtpError, setDropOtpError] = useState("");

    const userData = useSelector(
        (state: RootState) => state.user.userData
    );

    const currentRole =
        String(userData?._id) === String(booking?.driver?._id)
            ? "driver"
            : "user";

    // Fetch Active Booking
    useEffect(() => {
        const fetchActiveBooking = async () => {
            setLoading(true);
            try {
                const { data } = await axios.get('/api/partner/my-active');

                console.log('Active Booking:', data.activeBooking);
                setBooking(data.activeBooking);
                setStatus(data.activeBooking.bookingStatus);

                setPickUpPos([
                    data.activeBooking.pickupLocation.coordinates[1],
                    data.activeBooking.pickupLocation.coordinates[0]
                ]);

                setDropPos([
                    data.activeBooking.dropLocation.coordinates[1],
                    data.activeBooking.dropLocation.coordinates[0]
                ]);
            } catch (error) {
                console.error('Error fetching active booking:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchActiveBooking();
    }, []);

    const onChatToogle = () => {
        setChatOpen(prev => !prev)
    }

    // Get Driver's Current Position
    useEffect(() => {
        const bookingId = booking?._id;
        if (!bookingId || !navigator.geolocation) return;
        const socket = getSocket();

        const watchId = navigator.geolocation.watchPosition((pos) => {
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;

            setDriverPos([lat, lon]);

            socket.emit("driver-location-update", {
                bookingId, latitude: lat, longitude: lon, status: status
            })
        },
            (error) => { console.error('Error getting geolocation:', error); },
            { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 });

        return () => {
            navigator.geolocation.clearWatch(watchId);
            socket.off("driver-location-update");
        };
    }, [booking?._id, status]);

    if (loading) {
        return (
            <div className="h-screen w-full bg-zinc-900 flex items-center justify-center">
                <div className="flex flex-col gap-4 items-center">
                    <div className="w-12 h-12 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                    <p className="text-sm text-white/40 tracking-widest uppercase font-medium">
                        Loading ride...
                    </p>
                </div>
            </div >
        )
    }

    // Send pickup OTP
    const sendPickupOtp = async () => {
        if (!booking?._id) return;

        setLoadingPickupOtp(true);
        setPickupOtpError("");

        try {
            await axios.post(
                "/api/partner/bookings/otp/pickup/send",
                { bookingId: booking._id }
            );

            setPickupOtp("");
            setPickupOtpMode(true);
        } catch (error: any) {
            setPickupOtpError(
                error.response?.data?.message ||
                "Failed to send pickup OTP. Please try again."
            );
        } finally {
            setLoadingPickupOtp(false);
        }
    };


    // Verify pickup OTP
    const handleVerifyPickupOtp = async () => {
        if (!booking?._id) return;

        setPickupOtpError("");

        if (pickupOtp.length !== 4) {
            setPickupOtpError("Please enter the 4-digit OTP");
            return;
        }

        setLoadingPickupOtp(true);

        try {
            await axios.post(
                "/api/partner/bookings/otp/pickup/verify",
                {
                    bookingId: booking._id,
                    otp: pickupOtp,
                }
            );

            // Update booking and ride status
            setBooking(prev =>
                prev
                    ? { ...prev, bookingStatus: "started" }
                    : prev
            );

            setStatus("started");

            // Close pickup OTP section
            setPickupOtpVerified(true);
            setPickupOtpMode(false);
            setPickupOtp("");
            setPickupOtpError("");

        } catch (error: any) {
            setPickupOtpError(
                error.response?.data?.message ||
                "Invalid OTP. Please try again."
            );
        } finally {
            setLoadingPickupOtp(false);
        }
    };

    //send drop otp to user
    const sendDropOtp = async () => {
        if (!booking?._id) return;

        setLoadingDropOtp(true);
        setDropOtpError("");

        try {
            await axios.post(
                "/api/partner/bookings/otp/drop/send",
                { bookingId: booking._id }
            );

            setDropOtp("");
            setDropOtpMode(true);
        } catch (error: any) {
            setDropOtpError(
                error.response?.data?.message ||
                "Failed to send drop OTP. Please try again."
            );
        } finally {
            setLoadingDropOtp(false);
        }
    }

    // Verify drop otp
    const handleVerifyDropOtp = async () => {
        if (!booking?._id) return;

        setDropOtpError("");

        if (dropOtp.length !== 4) {
            setDropOtpError("Please enter the 4-digit OTP");
            return;
        }

        setLoadingDropOtp(true);

        try {
            await axios.post(
                "/api/partner/bookings/otp/drop/verify",
                {
                    bookingId: booking._id,
                    otp: dropOtp,
                }
            );

            // Update booking and ride status
            setBooking(prev =>
                prev
                    ? { ...prev, bookingStatus: "completed" }
                    : prev
            );

            setStatus("completed");

            // Close pickup OTP section
            setDropOtpVerified(true);
            setDropOtpMode(false);
            setDropOtp("");
            setDropOtpError("");

        } catch (error: any) {
            setDropOtpError(
                error.response?.data?.message ||
                "Invalid OTP. Please try again."
            );
        } finally {
            setLoadingDropOtp(false);
        }
    };

    // complete ride ui
    if (status === "completed" && booking) {
        return (
            <CompletedUi booking={booking} role={currentRole} />
        )
    }

    const cfg = STATUS_LABEL[booking?.bookingStatus || "confirmed"];

    const isActive = ["confirmed", "started"].includes(status);
    const canChat = ["confirmed", "started"].includes(status);
    const displayEta = status === "confirmed" ? etaToPickUp : etaToDrop;
    const displayDistance = status === "confirmed" ? distanceToPickUp : distanceToDrop;
    const paymentStatus = PAYMENT_BADGE[booking?.paymentStatus || "pending"];

    const panelProps = { isActive, displayDistance, displayEta, cfg, status, booking, paymentStatus, canChat, chatOpen, onChatToogle }


    const OTPSlot = (props: SlotProps) => (
        <div
            className={`w-12 h-14 sm:w-14 sm:h-14 text-center text-lg font-semibold
        rounded-xl bg-white border outline-none flex items-center justify-center
        transition-all ${props.isActive
                    ? "border-black ring-2 ring-black/10"
                    : "border-zinc-300"
                }`}
        >
            {props.char}

            {props.hasFakeCaret && (
                <div className="w-px h-5 bg-black animate-pulse" />
            )}
        </div>
    );

    return (
        <div className="h-screen w-full bg-zinc-100 flex flex-col lg:flex-row overflow-hidden">
            <div className="relative flex-1 h-full z-0">
                <LiveRideMap
                    driverLocation={diverPos}
                    pickupLocation={pickUpPos}
                    dropLocation={dropPos}
                    mapStatus={booking ? MAP_STATUS[booking.bookingStatus] : "arriving"}
                    onStats={(distanceToPickUp, distanceToDrop, etaToPickUp, etaToDrop) => {
                        setDistanceToPickUp(distanceToPickUp);
                        setDistanceToDrop(distanceToDrop);
                        setEtaToPickUp(etaToPickUp);
                        setEtaToDrop(etaToDrop);
                    }}
                />

                <motion.div
                    initial={{ opacity: 0, y: -16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, duration: 0.5 }}
                    className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none z-100 "
                >
                    <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full 
                                     shadow-lg border border-zinc-100">
                        <span className={`w-2 h-2 rounded-full ${cfg.dot} animate-pulse`}></span>
                        <span className="text-xs font-semibold tracking-wide text-zinc-900">
                            {cfg.label}
                        </span>
                    </div>
                </motion.div>
            </div>

            <motion.div
                initial={{ opacity: 0, x: 60 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="hidden lg:flex w-105 xl:w-115 bg-white boder-l border-zinc-100 rounded-tl-2xl flex-col overflow-hidden "
            >
                <div className="bg-zinc-950 px-6 py-5 shrink-0">
                    <p className="text-zinc-500 text-[10px] tracking-[0.2em] uppercase font-semibold mb-1">
                        Driver Panel
                    </p>

                    <div className="flex items-center justify-between">
                        <h1 className="text-xl font-bold text-white">Active Ride</h1>
                        {isActive && (
                            <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full">
                                <Zap size={12} className="text-amber-400" />
                                <span className="text-white text-xs font-semibold">{Math.round(displayEta / 60)} min.</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto scrollbar-hidden">
                        <PanelContent {...panelProps} />
                    </div>

                    <div className="shrink-0 border-t border-zinc-100 bg-white px-5 py-4">
                        <AnimatePresence mode="wait">
                            {/* Step 1: Arrived at pickup */}

                            {status === "confirmed" && !pickupOtpMode && !pickupOtpVerified && (
                                <motion.button
                                    key="arrived"
                                    onClick={sendPickupOtp}
                                    disabled={loadingPickupOtp}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    className="w-full bg-zinc-900 hover:bg-zinc-800 active:scale-97 
                                    text-white py-4 rounded-2xl font-bold text-sm tracking-wide transition-all
                                    flex items-center justify-center gap-2"
                                >
                                    {loadingPickupOtp ? (
                                        <>
                                            <CircleDashed size={16} className="animate-spin" />
                                            Sending OTP...
                                        </>
                                    ) : (
                                        <>
                                            <MapPin size={15} />
                                            <p className="text-sm text-white">
                                                I have arrived at pickup.
                                            </p>
                                        </>
                                    )}

                                </motion.button>
                            )}
                            {status === "confirmed" && !pickupOtpMode && pickupOtpError && (
                                <p className="mt-2 text-center text-xs text-red-500">{pickupOtpError}</p>
                            )}

                            {/* Step 2: Verify pickup OTP */}
                            {status === "confirmed" && pickupOtpMode && !pickupOtpVerified && (
                                <motion.div
                                    key="pickup-otp"
                                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.98 }}
                                    transition={{ duration: 0.3 }}
                                    className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 overflow-hidden"
                                >
                                    <h2 className="text-lg font-semibold text-zinc-900 text-center"> Verify Pickup OTP</h2>

                                    <p className="mt-2 text-sm text-zinc-500 text-center">
                                        ask customer for the 4-digit OTP
                                    </p>

                                    <div className="mt-4 flex justify-center">
                                        <OTPInput
                                            maxLength={4}
                                            value={pickupOtp}
                                            onChange={(value) => {
                                                setPickupOtp(value);
                                                setPickupOtpError("");
                                            }}
                                            containerClassName="flex items-center justify-center gap-3 sm:gap-4 w-full"
                                            render={({ slots }) => (
                                                <>
                                                    {slots.map((slot, idx) => (
                                                        <OTPSlot
                                                            key={idx}
                                                            {...slot}
                                                        />
                                                    ))}
                                                </>
                                            )}
                                        />
                                    </div>

                                    {pickupOtpError && (
                                        <p className="mt-3 text-red-500 text-xs text-center">
                                            {pickupOtpError}
                                        </p>
                                    )}
                                    <Button
                                        variant="default"
                                        className="w-[80%] max-w-xs h-11 font-semibold rounded-full mt-3 mx-auto flex"
                                        disabled={loadingPickupOtp || pickupOtp.length !== 4}
                                        onClick={handleVerifyPickupOtp}
                                    >
                                        {loadingPickupOtp ? (
                                            <CircleDashed size={18} className="animate-spin" />
                                        ) : (
                                            "Verify Pickup OTP"
                                        )}
                                    </Button>
                                </motion.div>
                            )}

                            {/* Step 3: Arrived at drop location */}
                            {status === "started" && !dropOtpMode && !dropOtpVerified && (
                                <motion.button
                                    key="arrived-drop"
                                    onClick={sendDropOtp}
                                    disabled={loadingDropOtp}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    className="w-full bg-zinc-900 hover:bg-zinc-800 active:scale-97 
                                    text-white py-4 rounded-2xl font-bold text-sm tracking-wide transition-all
                                    flex items-center justify-center gap-2"
                                >
                                    {loadingDropOtp ? (
                                        <>
                                            <CircleDashed size={16} className="animate-spin" />
                                            Sending OTP...
                                        </>
                                    ) : (
                                        <>
                                            <Navigation size={15} />
                                            <p className="text-sm text-white">
                                                I have arrived at the drop location.
                                            </p>
                                        </>
                                    )}

                                </motion.button>
                            )}

                            {status === "started" && !dropOtpMode && dropOtpError && (
                                <p className="mt-2 text-center text-xs text-red-500">{dropOtpError}</p>
                            )}

                            {/* step 4 : Verify Drop Otp */}
                            {status === "started" && dropOtpMode && !dropOtpVerified && (
                                <motion.div
                                    key="drop-otp"
                                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.98 }}
                                    transition={{ duration: 0.3 }}
                                    className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 overflow-hidden"
                                >
                                    <h2 className="text-lg font-semibold text-zinc-900 text-center"> Verify Drop OTP</h2>

                                    <p className="mt-2 text-sm text-zinc-500 text-center">
                                        ask customer for the 4-digit OTP
                                    </p>

                                    <div className="mt-4 flex justify-center">
                                        <OTPInput
                                            maxLength={4}
                                            value={dropOtp}
                                            onChange={(value) => {
                                                setDropOtp(value);
                                                setDropOtpError("");
                                            }}
                                            containerClassName="flex items-center justify-center gap-3 sm:gap-4 w-full"
                                            render={({ slots }) => (
                                                <>
                                                    {slots.map((slot, idx) => (
                                                        <OTPSlot
                                                            key={idx}
                                                            {...slot}
                                                        />
                                                    ))}
                                                </>
                                            )}
                                        />
                                    </div>

                                    {dropOtpError && (
                                        <p className="mt-3 text-red-500 text-xs text-center">
                                            {dropOtpError}
                                        </p>
                                    )}
                                    <Button
                                        variant="default"
                                        className="w-[80%] max-w-xs h-11 font-semibold rounded-full mt-3 mx-auto flex"
                                        disabled={loadingDropOtp || dropOtp.length !== 4}
                                        onClick={handleVerifyDropOtp}
                                    >
                                        {loadingDropOtp ? (
                                            <CircleDashed size={18} className="animate-spin" />
                                        ) : (
                                            "Verify Drop OTP"
                                        )}
                                    </Button>
                                </motion.div>
                            )}

                            {/* Step 5: Drop verified */}
                            {/* {status === "completed" && (
                                <motion.div
                                    key="ride-complete"
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-zinc-200 border border-zinc-200 rounded-2xl p-4 text-center"
                                >
                                    <p className="font-bold text-black tracking-wider">
                                        Drop Verified Successfully!
                                    </p>
                                    <p className="text-xs text-emerald-600 mt-1 tracking-wide">
                                        Your ride has completed.
                                    </p>
                                </motion.div>
                            )} */}
                        </AnimatePresence>

                    </div>


                </div>
            </motion.div>

            {/* responsive view */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 z-20 pointer-events-none">
                <motion.div
                    animate={{ height: expanded ? "82vh" : 142 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="bg-white/95 backdrop-blur-sm flex flex-col border-t border-zinc-100 rounded-t-2xl shadow-[0_-8px_30px_rgba(0,0,0,0.08)] overflow-hidden pointer-events-auto"
                >
                    {/* Drag Handle & Collapsed Peek Header */}
                    <div
                        className="shrink-0 cursor-pointer select-none px-5 pb-3"
                        onClick={() => setExpanded((prev) => !prev)}
                    >
                        <div className="pt-3 pb-3">
                            <div className="w-10 h-1 bg-zinc-300 rounded-full mx-auto" />
                        </div>

                        <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 mb-0.5">
                                    <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot} animate-pulse`} />
                                    <p className="text-sm font-bold text-zinc-900 truncate">
                                        {cfg.label}
                                    </p>
                                </div>
                                <p className="text-xs text-zinc-500 truncate">
                                    {cfg.sublabel}
                                </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                {isActive && (
                                    <div className="flex items-center gap-1.5 bg-zinc-950 text-white px-3 py-1.5 rounded-full">
                                        <Zap size={12} className="text-amber-400" />
                                        <span className="text-xs font-semibold">
                                            {Math.round(displayEta / 60)} min
                                        </span>
                                    </div>
                                )}
                                <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${paymentStatus.cls}`}>
                                    {paymentStatus.label}
                                </span>
                            </div>
                        </div>

                        {isActive && (
                            <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
                                <span>
                                    Distance: <strong className="text-zinc-900">{Number(displayDistance || 0).toFixed(2)} km</strong>
                                </span>
                                <span className="font-medium text-zinc-400">
                                    {expanded ? "Tap to collapse" : "Tap for details"}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Expanded Content */}
                    <div className="flex-1 overflow-y-auto scrollbar-hidden border-t border-zinc-100">
                        <PanelContent {...panelProps} />
                    </div>

                    <div className="shrink-0 border-t border-zinc-100 bg-white px-5 py-4">
                        <AnimatePresence mode="wait">
                            {/* Step 1: Arrived at pickup */}
                            {status === "confirmed" && !pickupOtpMode && !pickupOtpVerified && (
                                <motion.button
                                    key="arrived"
                                    onClick={sendPickupOtp}
                                    disabled={loadingPickupOtp}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    className="w-full bg-zinc-900 hover:bg-zinc-800 active:scale-97 
                                    text-white py-4 rounded-2xl font-bold text-sm tracking-wide transition-all
                                    flex items-center justify-center gap-2"
                                >
                                    {loadingPickupOtp ? (
                                        <>
                                            <CircleDashed size={16} className="animate-spin" />
                                            Sending OTP...
                                        </>
                                    ) : (
                                        <>
                                            <MapPin size={15} />
                                            <p className="text-sm text-white">
                                                I have arrived at pickup.
                                            </p>
                                        </>
                                    )}

                                </motion.button>
                            )}

                            {status === "confirmed" && !pickupOtpMode && pickupOtpError && (
                                <p className="mt-2 text-center text-xs text-red-500">{pickupOtpError}</p>
                            )}

                            {/* Step 2: Verify pickup OTP */}
                            {status === "confirmed" && pickupOtpMode && !pickupOtpVerified && (
                                <motion.div
                                    key="pickup-otp"
                                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.98 }}
                                    transition={{ duration: 0.3 }}
                                    className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 overflow-hidden"
                                >
                                    <h2 className="text-lg font-semibold text-zinc-900 text-center"> Verify Pickup OTP</h2>

                                    <p className="mt-2 text-sm text-zinc-500 text-center">
                                        ask customer for the 4-digit OTP
                                    </p>

                                    <div className="mt-4 flex justify-center">
                                        <OTPInput
                                            maxLength={4}
                                            value={pickupOtp}
                                            onChange={(value) => {
                                                setPickupOtp(value);
                                                setPickupOtpError("");
                                            }}
                                            containerClassName="flex items-center justify-center gap-3 sm:gap-4 w-full"
                                            render={({ slots }) => (
                                                <>
                                                    {slots.map((slot, idx) => (
                                                        <OTPSlot
                                                            key={idx}
                                                            {...slot}
                                                        />
                                                    ))}
                                                </>
                                            )}
                                        />
                                    </div>

                                    {pickupOtpError && (
                                        <p className="mt-3 text-red-500 text-xs text-center">
                                            {pickupOtpError}
                                        </p>
                                    )}
                                    <Button
                                        variant="default"
                                        className="w-[80%] max-w-xs h-11 font-semibold rounded-full mt-3 mx-auto flex"
                                        disabled={loadingPickupOtp || pickupOtp.length !== 4}
                                        onClick={handleVerifyPickupOtp}
                                    >
                                        {loadingPickupOtp ? (
                                            <CircleDashed size={18} className="animate-spin" />
                                        ) : (
                                            "Verify Pickup OTP"
                                        )}
                                    </Button>
                                </motion.div>
                            )}


                            {/* Step 3: Arrived at drop location */}
                            {status === "started" && !dropOtpMode && !dropOtpVerified && (
                                <motion.button
                                    key="arrived-drop"
                                    onClick={sendDropOtp}
                                    disabled={loadingDropOtp}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    className="w-full bg-zinc-900 hover:bg-zinc-800 active:scale-97 
                                    text-white py-4 rounded-2xl font-bold text-sm tracking-wide transition-all
                                    flex items-center justify-center gap-2"
                                >
                                    {loadingDropOtp ? (
                                        <>
                                            <CircleDashed size={16} className="animate-spin" />
                                            Sending OTP...
                                        </>
                                    ) : (
                                        <>
                                            <Navigation size={15} />
                                            <p className="text-sm text-white">
                                                I have arrived at the drop location.
                                            </p>
                                        </>
                                    )}
                                </motion.button>
                            )}

                            {status === "started" && !dropOtpMode && dropOtpError && (
                                <p className="mt-2 text-center text-xs text-red-500">{dropOtpError}</p>
                            )}

                            {/* step 4 : Verify Drop Otp */}
                            {status === "started" && dropOtpMode && !dropOtpVerified && (
                                <motion.div
                                    key="drop-otp"
                                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.98 }}
                                    transition={{ duration: 0.3 }}
                                    className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 overflow-hidden"
                                >
                                    <h2 className="text-lg font-semibold text-zinc-900 text-center"> Verify Drop OTP</h2>

                                    <p className="mt-2 text-sm text-zinc-500 text-center">
                                        ask customer for the 4-digit OTP
                                    </p>

                                    <div className="mt-4 flex justify-center">
                                        <OTPInput
                                            maxLength={4}
                                            value={dropOtp}
                                            onChange={(value) => {
                                                setDropOtp(value);
                                                setDropOtpError("");
                                            }}
                                            containerClassName="flex items-center justify-center gap-3 sm:gap-4 w-full"
                                            render={({ slots }) => (
                                                <>
                                                    {slots.map((slot, idx) => (
                                                        <OTPSlot
                                                            key={idx}
                                                            {...slot}
                                                        />
                                                    ))}
                                                </>
                                            )}
                                        />
                                    </div>

                                    {dropOtpError && (
                                        <p className="mt-3 text-red-500 text-xs text-center">
                                            {dropOtpError}
                                        </p>
                                    )}
                                    <Button
                                        variant="default"
                                        className="w-[80%] max-w-xs h-11 font-semibold rounded-full mt-3 mx-auto flex"
                                        disabled={loadingDropOtp || dropOtp.length !== 4}
                                        onClick={handleVerifyDropOtp}
                                    >
                                        {loadingDropOtp ? (
                                            <CircleDashed size={18} className="animate-spin" />
                                        ) : (
                                            "Verify Drop OTP"
                                        )}
                                    </Button>
                                </motion.div>
                            )}

                            {/* Step 5: Drop verified */}
                            {/* {status === "completed" && (
                                <motion.div
                                    key="ride-complete"
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-zinc-200 border border-zinc-200 rounded-2xl p-4 text-center"
                                >
                                    <p className="font-bold text-black tracking-wider">
                                        Drop Verified Successfully!
                                    </p>
                                    <p className="text-xs text-emerald-600 mt-1 tracking-wide">
                                        Your ride has completed.
                                    </p>
                                </motion.div>
                            )} */}
                        </AnimatePresence>

                    </div>
                </motion.div>
            </div>
        </div>
    );
}