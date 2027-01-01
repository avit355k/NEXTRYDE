
"use client";

import { motion } from "motion/react";
import {
    CheckCircle2,
    MapPin,
    Navigation,
    CalendarDays,
    Clock,
    IndianRupee,
    User,
    Phone,
    CarFront,
    Receipt,
    Wallet,
    ShieldCheck,
} from "lucide-react";

import { IBooking } from "@/models/booking.model";

type CompletedUiProps = {
    booking: IBooking;
    role: "driver" | "user";
};

type PopulatedUser = {
    _id?: string;
    name?: string;
    mobileNumber?: string;
};

type PopulatedVehicle = {
    vehicleModel?: string;
    number?: string;
    type?: string;
};

type CompletedBooking = IBooking & {
    user?: PopulatedUser | string;
    driver?: PopulatedUser | string;
    vehicle?: PopulatedVehicle | string;
    partnerAmount?: number;
    adminCommission?: number;
    createdAt?: string | Date;
    updatedAt?: string | Date;
};

const formatCurrency = (amount?: number) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const formatDate = (date?: string | Date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatTime = (date?: string | Date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
    });
};

export default function CompletedUi({
    booking,
    role,
}: CompletedUiProps) {
    const data = booking as CompletedBooking;

    const isDriver = role === "driver";

    // Driver sees customer details.
    // User sees driver details.
    const contactPerson = isDriver ? data.user : data.driver;

    const contactName =
        typeof contactPerson === "object" && contactPerson
            ? contactPerson.name
            : isDriver
                ? "Customer"
                : "Driver";

    const contactMobile =
        typeof contactPerson === "object" && contactPerson
            ? contactPerson.mobileNumber
            : undefined;

    const vehicle =
        typeof data.vehicle === "object" && data.vehicle
            ? data.vehicle
            : undefined;

    const displayAmount = isDriver
        ? data.partnerAmount ?? data.fare
        : data.fare;

    const paymentStatus = data.paymentStatus || "pending";

    const paymentLabel: Record<string, string> = {
        paid: "Paid Online",
        cash: "Cash Payment",
        pending: "Payment Pending",
        failed: "Payment Failed",
        refunded: "Refunded",
    };

    const isPaymentComplete =
        paymentStatus === "paid" || paymentStatus === "cash";

    return (
        <div className="min-h-screen w-full bg-zinc-100 px-4 py-6 sm:px-6 lg:px-10">

            <div className="mx-auto max-w-5xl">

                {/* Success Header */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative mb-6 overflow-hidden rounded-3xl bg-zinc-950 px-6 py-10 text-center text-white sm:py-12"
                >
                    <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
                    <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

                    <div className="relative z-10">
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{
                                type: "spring",
                                stiffness: 180,
                                delay: 0.2,
                            }}
                            className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10"
                        >
                            <CheckCircle2
                                size={42}
                                className="text-emerald-400"
                            />
                        </motion.div>

                        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.25em] text-emerald-400">
                            NextRyde
                        </p>

                        <h1 className="text-2xl font-bold sm:text-4xl">
                            {isDriver
                                ? "Ride Successfully Completed!"
                                : "Your Ride is Completed!"}
                        </h1>

                        <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-400 sm:text-base">
                            {isDriver
                                ? "Great job! You have successfully completed this trip."
                                : "Thank you for riding with NextRyde. We hope you had a great journey."}
                        </p>

                        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-sm font-medium text-emerald-300">
                            <ShieldCheck size={16} />
                            Ride Completed
                        </div>
                    </div>
                </motion.div>

                {/* Receipt Card */}
                <motion.div
                    initial={{ opacity: 0, y: 25 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                    className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm"
                >

                    {/* Fare Summary */}
                    <div className="border-b border-zinc-100 p-6 sm:p-8">
                        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

                            <div>
                                <p className="text-sm font-medium text-zinc-500">
                                    {isDriver
                                        ? "Your Earnings"
                                        : "Total Ride Fare"}
                                </p>

                                <div className="mt-2 flex items-center gap-1">
                                    <IndianRupee
                                        size={26}
                                        className="text-zinc-900"
                                    />

                                    <h2 className="text-4xl font-bold tracking-tight text-zinc-950">
                                        {Number(displayAmount || 0).toLocaleString("en-IN")}
                                    </h2>
                                </div>

                                <p className="mt-2 text-sm text-zinc-500">
                                    {isDriver
                                        ? "Your earning from this completed ride"
                                        : "Final amount for your journey"}
                                </p>
                            </div>

                            <div className="flex items-center gap-3 self-start rounded-2xl bg-emerald-50 px-4 py-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100">
                                    {isDriver ? (
                                        <Wallet
                                            size={20}
                                            className="text-emerald-700"
                                        />
                                    ) : (
                                        <Receipt
                                            size={20}
                                            className="text-emerald-700"
                                        />
                                    )}
                                </div>

                                <div>
                                    <p className="text-xs text-zinc-500">
                                        Payment Status
                                    </p>
                                    <p className="text-sm font-bold text-emerald-700">
                                        {paymentLabel[paymentStatus] || paymentStatus}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Booking ID */}
                    <div className="flex flex-col justify-between gap-2 border-b border-dashed border-zinc-200 bg-zinc-50 px-6 py-4 sm:flex-row sm:items-center sm:px-8">
                        <p className="text-sm text-zinc-500">
                            Booking Reference
                        </p>

                        <p className="break-all font-mono text-sm font-semibold text-zinc-800">
                            #{String(data._id)}
                        </p>
                    </div>

                    {/* Route Details */}
                    <div className="p-6 sm:p-8">
                        <h3 className="mb-6 text-lg font-bold text-zinc-900">
                            Journey Details
                        </h3>

                        <div className="relative space-y-7">

                            <div className="absolute left-2.75 top-7 h-[calc(100%-54px)] border-l-2 border-dashed border-zinc-200" />

                            {/* Pickup */}
                            <div className="relative flex gap-4">
                                <div className="z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                                    <MapPin
                                        size={14}
                                        className="text-emerald-700"
                                    />
                                </div>

                                <div className="min-w-0">
                                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                                        Pickup Location
                                    </p>
                                    <p className="text-sm font-medium leading-relaxed text-zinc-800">
                                        {data.pickupAddress || "Pickup location unavailable"}
                                    </p>
                                </div>
                            </div>

                            {/* Drop */}
                            <div className="relative flex gap-4">
                                <div className="z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-100">
                                    <Navigation
                                        size={14}
                                        className="text-red-600"
                                    />
                                </div>

                                <div className="min-w-0">
                                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-red-600">
                                        Drop Location
                                    </p>
                                    <p className="text-sm font-medium leading-relaxed text-zinc-800">
                                        {data.dropAddress || "Drop location unavailable"}
                                    </p>
                                </div>
                            </div>

                        </div>
                    </div>

                    {/* Contact and Vehicle */}
                    <div className="grid gap-4 border-t border-zinc-100 p-6 sm:grid-cols-2 sm:p-8">

                        {/* Contact Person */}
                        <div className="rounded-2xl border border-zinc-200 p-5">
                            <div className="mb-4 flex items-center gap-2">
                                <User size={18} className="text-zinc-500" />
                                <h3 className="font-bold text-zinc-900">
                                    {isDriver ? "Customer Details" : "Driver Details"}
                                </h3>
                            </div>

                            <p className="font-semibold text-zinc-800">
                                {contactName || (isDriver ? "Customer" : "Driver")}
                            </p>

                            {contactMobile ? (
                                <a
                                    href={`tel:${contactMobile}`}
                                    className="mt-2 flex items-center gap-2 text-sm text-zinc-500 transition hover:text-emerald-700"
                                >
                                    <Phone size={14} />
                                    {contactMobile}
                                </a>
                            ) : (
                                <p className="mt-2 text-sm text-zinc-400">
                                    Contact number unavailable
                                </p>
                            )}
                        </div>

                        {/* Vehicle */}
                        <div className="rounded-2xl border border-zinc-200 p-5">
                            <div className="mb-4 flex items-center gap-2">
                                <CarFront size={18} className="text-zinc-500" />
                                <h3 className="font-bold text-zinc-900">
                                    Vehicle Details
                                </h3>
                            </div>

                            <p className="font-semibold capitalize text-zinc-800">
                                {vehicle?.vehicleModel || "Vehicle"}
                            </p>

                            <p className="mt-1 text-sm text-zinc-500">
                                {vehicle?.number || "Registration unavailable"}
                            </p>

                            {vehicle?.type && (
                                <span className="mt-3 inline-block rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium capitalize text-zinc-600">
                                    {vehicle.type}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Booking Summary */}
                    <div className="border-t border-zinc-100 bg-zinc-50 p-6 sm:p-8">
                        <h3 className="mb-5 font-bold text-zinc-900">
                            Booking Summary
                        </h3>

                        <div className="grid gap-5 sm:grid-cols-2">

                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white">
                                    <CalendarDays
                                        size={18}
                                        className="text-zinc-500"
                                    />
                                </div>
                                <div>
                                    <p className="text-xs text-zinc-500">
                                        Booking Date
                                    </p>
                                    <p className="text-sm font-semibold text-zinc-800">
                                        {formatDate(data.createdAt)}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white">
                                    <Clock
                                        size={18}
                                        className="text-zinc-500"
                                    />
                                </div>
                                <div>
                                    <p className="text-xs text-zinc-500">
                                        Booking Time
                                    </p>
                                    <p className="text-sm font-semibold text-zinc-800">
                                        {formatTime(data.createdAt)}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white">
                                    <IndianRupee
                                        size={18}
                                        className="text-zinc-500"
                                    />
                                </div>
                                <div>
                                    <p className="text-xs text-zinc-500">
                                        {isDriver ? "Your Earnings" : "Ride Fare"}
                                    </p>
                                    <p className="text-sm font-semibold text-zinc-800">
                                        {formatCurrency(displayAmount)}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white">
                                    <Wallet
                                        size={18}
                                        className="text-zinc-500"
                                    />
                                </div>
                                <div>
                                    <p className="text-xs text-zinc-500">
                                        Payment Method
                                    </p>
                                    <p className="text-sm font-semibold capitalize text-zinc-800">
                                        {paymentLabel[paymentStatus] || paymentStatus}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {isDriver && data.partnerAmount != null && (
                            <div className="mt-5 flex items-center justify-between border-t border-zinc-200 pt-4 text-sm">
                                <span className="text-zinc-500">
                                    Total Ride Fare
                                </span>
                                <span className="font-semibold text-zinc-800">
                                    {formatCurrency(data.fare)}
                                </span>
                            </div>
                        )}

                        {!isPaymentComplete && (
                            <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-700">
                                Payment status is {paymentStatus}. Please check the booking payment record for confirmation.
                            </p>
                        )}
                    </div>

                </motion.div>

                {/* Footer */}
                <div className="py-7 text-center">
                    <p className="text-sm font-semibold text-zinc-500">
                        Thank you for choosing{" "}
                        <span className="font-bold text-emerald-600">
                            NextRyde
                        </span>
                    </p>

                    <p className="mt-1 text-xs text-zinc-400">
                        {isDriver
                            ? "Keep moving. Keep earning."
                            : "Your journey, our priority."}
                    </p>
                </div>

            </div>
        </div>
    );
}
