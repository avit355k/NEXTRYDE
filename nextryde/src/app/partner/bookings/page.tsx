"use client";

import { getSocket } from "@/lib/socket";
import { IBooking } from "@/models/booking.model";
import axios from "axios";
import { Bike, Calendar, Car, CarIcon, ChevronRightIcon, IndianRupee, Loader2, MapPin, Phone, Truck, User } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface PopulatedUser {
    _id: string;
    name: string;
    email: string;
}

interface PopulatedVehicle {
    _id: string;
    type: string;
    vehicleModel: string;
    number: string;
}

interface PartnerBooking extends Omit<IBooking, "user" | "driver" | "vehicle" | "_id" | "createdAt" | "updatedAt"> {
    _id: string;
    user: PopulatedUser;
    driver: PopulatedUser;
    vehicle: PopulatedVehicle;
    createdAt?: string;
    updatedAt?: string;
}

const statuses = [
    "all",
    "requested",
    "awaiting_payment",
    "confirmed",
    "started",
    "completed",
    "cancelled",
    "rejected",
    "expired",
];

export default function Page() {

    const router = useRouter();

    const [bookings, setBookings] = useState<PartnerBooking[]>([]);
    const [selectStatus, setSelectStatus] = useState("all");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const socket = getSocket();
        const fetchBookings = async () => {
            setLoading(true);

            try {
                const { data } = await axios.get("/api/partner/bookings");

                console.log(data);

                setBookings(data.bookings || []);
            } catch (error) {
                console.error("Error fetching bookings:", error);
            } finally {
                setLoading(false);
            }
        };

        const events = ["new-booking", "accept-booking", "reject-booking", "cancel-booking", "confirm-booking", "connect"];
        events.forEach((e) => socket.on(e, fetchBookings));
        setLoading(true); // spinner on first load only
        fetchBookings();

        return () => {
            events.forEach((e) => socket.off(e, fetchBookings));
        };
    }, []);

    const filterBookings =
        selectStatus === "all"
            ? bookings
            : bookings.filter(
                (b) => b.bookingStatus === selectStatus
            );

    const getStatusColor = (status: string) => {
        const colors: Record<string, string> = {
            confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
            completed: "bg-teal-50 text-teal-700 border-teal-200",
            requested: "bg-amber-50 text-amber-700 border-amber-200",
            awaiting_payment: "bg-blue-50 text-blue-700 border-blue-200",
            cencelled: "bg-rose-50 text-rose-700 border-rose-200",
            rejected: "bg-red-50 text-red-700 border-red-200",
            expired: "bg-gray-50 text-gray-700 border-gray-200",
        };
        return colors[status] || "bg-gray-50 text-gray-700 border-gray-200"
    }

    const getVehicleIcon = (vehicleType?: string) => {
        switch (vehicleType?.toLocaleLowerCase()) {
            case 'bike':
                return <Bike className="w-4 h-4 text-gray-400" />;
            case 'auto':
                return <CarIcon className="w-4 h-4 text-gray-400" />;
            case 'truck':
                return <Truck className="w-4 h-4 text-gray-400" />;
            case 'loading':
            case 'car':
            default:
                return <CarIcon className="w-4 h-4 text-gray-400" />;
        };
    }

    const formatDate = (dateString?: string | null): string => {
        if (!dateString) return '';

        const date = new Date(dateString);
        if (isNaN(date.getTime())) return '';

        return new Intl.DateTimeFormat('en-US', {
            day: 'numeric',
            month: 'short',
            hour: 'numeric',
            minute: '2-digit',
        })
            .format(date)
            .replace(',', '');
    };

    const paymentStatusStyles = {
        paid: "bg-green-100 text-green-600",
        pending: "bg-yellow-100 text-yellow-700",
        cash: "bg-blue-100 text-blue-700",
        failed: "bg-red-100 text-red-600",
    };


    return (
        <div className="min-h-screen bg-gray-50">
            <div className="bg-white border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ">
                    <div className="max-w-3xl mx-auto py-6">
                        <div className=" flex items-center gap-3">
                            <div className="bg-blue-100 p-2 rounded-lg">
                                <Car className=" w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-semibold text-gray-900">Partner Bookings</h1>
                                <p className="text-sm text-gray-500 mt-1">
                                    {bookings.length} {bookings.length === 1 ? "ride" : "rides"} assigned to you
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="max-w-3xl mx-auto">
                    <div className="flex items-center justify-between mb-6">
                        <div className="text-sm text-gray-500">
                            Showing {filterBookings.length} bookings
                        </div>
                        <select
                            value={selectStatus}
                            onChange={(e) => setSelectStatus(e.target.value)}
                            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                            {statuses.map((status) => (
                                <option key={status} value={status}>
                                    {status === "all"
                                        ? "All Bookings"
                                        : status.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                                </option>
                            ))}
                        </select>

                    </div>

                    {loading && (
                        <div className="flex justify-center py-16">
                            <Loader2 className="animate-spin w-8 h-8 text-black" />
                        </div>
                    )}

                    {/* Empty State */}
                    {!loading && filterBookings.length === 0 && (
                        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                            <Car className="w-12 h-12 text-gray-300 mx-auto mb-3" />

                            <h2 className="text-lg font-semibold text-gray-800">
                                {bookings.length === 0
                                    ? "No bookings yet"
                                    : "No matching bookings"}
                            </h2>

                            <p className="text-sm text-gray-500 mt-1">
                                {bookings.length === 0
                                    ? "Your assigned rides will appear here."
                                    : "Try selecting a different booking status."}
                            </p>
                        </div>
                    )}
                    {/* Booking Cards */}
                    {!loading && filterBookings.length > 0 && (
                        <div className="space-y-4">
                            {filterBookings.map((b, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className=""
                                >
                                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all overflow-hidden">

                                        <div className="flex items-center gap-3 p-4 bg-linear-to-r from-blue-50 to-indigo-50 border-b border-gray-200">
                                            <div className="w-12 h-12 flex items-center justify-center shrink-0 border-2 border-white bg-blue-200 rounded-full overflow-hidden">
                                                <User className="w-6 h-6 text-blue-600" />
                                            </div>

                                            <div className="flex-1 ">
                                                <div className="flex items-center justify-between">
                                                    <h3 className="font-semibold text-gray-900">
                                                        {b.user?.name?.toUpperCase() || "UNKNOWN CUSTOMER"}
                                                    </h3>
                                                    <span className={`px-2 py-1 rounded-full font-medium ${getStatusColor(b.bookingStatus)}`}>
                                                        {b.bookingStatus}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-1 mt-1 text-xs text-gray-600">
                                                    <Phone className="w-3 h-3" />
                                                    <span>{b.userMobileNumber}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="px-4 pt-3">
                                            <div className="bg-gray-50 rounded-lg p-2 flex items-center gap-2">
                                                {getVehicleIcon(b.vehicle.type)}
                                                <div className="text-xs text-gray-600">
                                                    {b.vehicle.vehicleModel} ● {b.vehicle.number || "Not Assigned"}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="p-4 space-y-3">
                                            <div className="flex items-start gap-3">
                                                <div className="flex shrink-0 w-6 h-6 bg-green-100 rounded-full 
                                                items-center justify-center">
                                                    <MapPin className="w-3 h-3 text-green-600" />
                                                </div>

                                                <div className="flex-1 ">
                                                    <span className="text-xs font-medium text-green-600 uppercase tracking-wider">
                                                        PICK UP
                                                    </span>
                                                    <p className="text-sm text-gray-700 mt-0.5 leading-relaxed">
                                                        {b.pickupAddress}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-start gap-3">
                                                <div className="flex shrink-0 w-6 h-6 bg-red-100 rounded-full 
                                                items-center justify-center">
                                                    <MapPin className="w-3 h-3 text-red-600" />
                                                </div>

                                                <div className="flex-1 ">
                                                    <span className="text-xs font-medium text-red-600 uppercase tracking-wider">
                                                        DROP
                                                    </span>
                                                    <p className="text-sm text-gray-700 mt-0.5 leading-relaxed">
                                                        {b.dropAddress}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-t border-gray-200">
                                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                                    <Calendar className="w-4 h-4 text-gray-400" />
                                                    <span>{formatDate(b.createdAt)}</span>
                                                </div>
                                                <div className="flex items-center gap-1 font-semibold text-gray-900">
                                                    <IndianRupee className="w-4 h-4 text-gray-400" />
                                                    <span>{b.fare}</span>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-t border-gray-200">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs text-gray-500">Payment:</span>
                                                    <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${paymentStatusStyles[b.paymentStatus] || "bg-gray-100 text-gray-600"
                                                        }`}>
                                                        {b.paymentStatus}
                                                    </span>
                                                </div>

                                                {(b.bookingStatus === "completed" || b.bookingStatus === "confirmed" || b.bookingStatus === "started") && (
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => router.push('/partner/active-ride')}
                                                            className="flex items-center gap-1 text-sm 
                                                    font-medium text-blue-600 hover:text-blue-700 
                                                    bg-blue-50 hover:bg-blue-100 px-4 py-1.5 rounded-lg transition-colors">
                                                            <span>Details</span>
                                                            <ChevronRightIcon className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>


                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}