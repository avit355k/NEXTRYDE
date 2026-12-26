"use client";

import { IBooking } from "@/models/booking.model";
import axios from "axios";
import { Clock, IndianRupee, Loader2, MapPin, Navigation } from "lucide-react";
import { useEffect, useState } from "react";
import { motion } from 'motion/react';
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { getSocket } from "@/lib/socket";


export default function PendingRequest() {

    const [bookings, setBookings] = useState<IBooking[]>([]);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const fetchPendingRequest = async (silent = false) => {
        try {
            if (!silent) setLoading(true);

            const { data } = await axios.get("/api/partner/bookings/pending");
            setBookings(data.pendingBookings || []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const socket = getSocket();
        const refresh = () => fetchPendingRequest(true);
        const events = ["new-booking", "cancel-booking", "connect"];

        events.forEach((e) => socket.on(e, refresh));
        fetchPendingRequest(); // load once when the page opens

        return () => {
            events.forEach((e) => socket.off(e, refresh));
        };
    }, []);

    const handleAccept = async (id: string) => {
        try {
            const { data } = await axios.post(`/api/partner/bookings/${id}/accept`);

            getSocket().emit("accept-booking", { to: data.booking.user, bookingId: id });
            router.push("/partner/bookings");

        } catch (error) {
            console.error(error)
        }
    }

    const handleReject = async (id: string) => {
        try {
            const { data } = await axios.post(`/api/partner/bookings/${id}/reject`);
            getSocket().emit("reject-booking", { to: data.booking.user, bookingId: id });
            setBookings((prev) => prev.filter((b) => String(b._id) !== id));
            // window.location.reload();

        } catch (error) {
            console.error(error)
        }
    }


    return (
        <div className="min-h-screen bg-[#f4f5f7] ">
            <div className="bg-white border-b border-gray-200">
                <div className="max-w-6xl mx-auto px-6 py-8">
                    <h1 className="text-4xl font-semibold text-gray-900">Ride Requests</h1>
                    <p className="text-lg text-gray-500 mt-3 ">Manage incoming ride request and respond in real time</p>
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-6 py-8">
                {loading ? (
                    <div className="flex justify-center py-20">
                        <Loader2 className="animate-spin text-gray-700" size={32} />
                    </div>
                ) : bookings.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-gray-200 p-16 shadow-sm">
                        <h2 className="text-xl font-semibold text-gray-800">
                            No pending ride requests
                        </h2>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {bookings.map((booking) => (
                            <motion.div
                                key={String(booking._id)}
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                                transition={{ duration: 0.25 }}
                                className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm hover:shadow-lg transition-shadow duration-300"
                            >
                                {/* Booking card content */}
                                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                                    <div className="flex-1 space-y-6">
                                        <div className="flex gap-4">
                                            <div className="bg-gray-100 p-3 rounded-lg flex
                                                items-center justify-center">
                                                <MapPin />
                                            </div>
                                            <div>
                                                <p className="text-xs uppercase text-gray-400 mb-1">Pickup Location</p>
                                                <p className="text-gray-900 font-medium">{booking.pickupAddress}</p>
                                            </div>
                                        </div>

                                        <div className="flex gap-4">
                                            <div className="bg-gray-100 p-3 rounded-lg flex
                                                items-center justify-center">
                                                <Navigation />
                                            </div>
                                            <div>
                                                <p className="text-xs uppercase text-gray-400 mb-1">Drop Location</p>
                                                <p className="text-gray-900 font-medium">{booking.dropAddress}</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 text-sm text-gray-500 mt-2 ">
                                            <Clock size={14} opacity={70} />
                                            <span className="font-medium">
                                                {new Date(booking?.createdAt!).toLocaleString("en-IN", {
                                                    day: "2-digit",
                                                    month: "short",
                                                    year: "numeric",
                                                    hour: "2-digit",
                                                    minute: "2-digit"
                                                })}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col justify-between lg:items-end gap-6 w-full lg:w-auto ">

                                        <div className="lg:left lg:text-right">
                                            <p className="text-xs tracking-wide text-gray-400 uppercase mb-1">
                                                Estimated Fare
                                            </p>
                                            <div className="flex items-center gap-2 text-3xl font-bold text-gray-900 lg:justify-end">
                                                <IndianRupee size={18} />
                                                {booking.fare}
                                            </div>
                                        </div>

                                        <div className="flex gap-4 w-full lg:w-auto">
                                            <Button onClick={() => handleAccept(booking._id.toString())}>
                                                Accept
                                            </Button>
                                            <Button variant="destructive" onClick={() => handleReject(booking._id.toString())}>
                                                Reject
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}