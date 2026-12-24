import { auth } from "@/auth";
import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import { User } from "@/models/user.model";
import { Vehicle } from "@/models/vehicle.model";
import axios from "axios";

import { NextRequest, NextResponse } from "next/server";

const ACTIVE = ["requested", "awaiting_payment", "confirmed", "started"];

const isCoord = (c: unknown): c is [number, number] =>
    Array.isArray(c) && c.length === 2 && c.every(Number.isFinite);


export async function POST(req: NextRequest) {
    try {
        await connectDb();
        const session = await auth();

        if (!session?.user.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        };

        const {
            driverId, vehicleId,
            pickupAddress, dropAddress,
            pickupLocation, dropLocation,
            fare, mobileNumber } = await req.json();

        if (!driverId || !vehicleId || !pickupAddress || !dropAddress || !mobileNumber ||
            !isCoord(pickupLocation?.coordinates) || !isCoord(dropLocation?.coordinates)
        ) {
            return NextResponse.json({ message: "Missing or invalid details" }, { status: 400 });
        }


        const [driver, vehicle] = await Promise.all([
            User.findById(driverId),
            Vehicle.findById(vehicleId),
        ]);

        if (!driver || driver.role !== "partner" || driver.partnerStatus !== "approved") {
            return NextResponse.json({ message: "Driver not available" }, { status: 404 });
        }

        if (!vehicle || String(vehicle.owner) !== String(driver._id) || vehicle.status !== "approved") {
            return NextResponse.json({ message: "Vehicle not available" }, { status: 404 });
        }

        // Find the latest booking for this user and selected driver
        const existing = await Booking.findOne({
            user: session.user.id,
            driver: driver._id,
        })
            .sort({ createdAt: -1 });

        if (existing && ACTIVE.includes(existing.bookingStatus)) {
            return NextResponse.json(
                {
                    success: true,
                    booking: existing,
                    existing: true,
                    message: "You already have an active booking with this driver",
                },
                { status: 200 }
            );
        }


        const booking = await Booking.create({
            user: session.user.id,
            driver: driver._id,
            vehicle: vehicle._id,

            pickupAddress,
            dropAddress,

            pickupLocation: { type: "Point", coordinates: pickupLocation.coordinates },
            dropLocation: { type: "Point", coordinates: dropLocation.coordinates },

            fare,

            userMobileNumber: mobileNumber,
            driverMobileNumber: driver.mobileNumber,

            bookingStatus: "requested",
        });

        try {
            await axios.post(
                `${process.env.SOCKET_SERVER_URL}/emit`,
                {
                    event: "new-booking",
                    userId: driverId,
                    data: booking,
                },
                {
                    headers: {
                        "x-socket-secret": process.env.SOCKET_EMIT_SECRET,
                    },
                    timeout: 5000,
                }
            );

            console.log("New booking notification sent.");
        } catch (socketError: any) {
            // Booking is already saved, so don't fail the booking API
            console.error(
                "Socket notification failed:",
                socketError.response?.data || socketError.message
            );
        }

        return NextResponse.json({ success: true, booking, existing: false }, { status: 201 });

    } catch (error) {
        console.error("create booking error:", error);
        return NextResponse.json({ message: "Failed to create booking" }, { status: 500 });
    };

}