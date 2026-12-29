
import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    try {
        await connectDb();

        // Get request body only once
        const { bookingId, otp } = await req.json();

        if (!bookingId || !otp) {
            return NextResponse.json(
                { message: "Booking ID and OTP are required" },
                { status: 400 }
            );
        }

        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return NextResponse.json(
                { message: "Booking not found" },
                { status: 404 }
            );
        }

        // Check booking status
        if (booking.bookingStatus !== "confirmed") {
            return NextResponse.json(
                { message: "Booking is not ready to start" },
                { status: 400 }
            );
        }

        // Check OTP expiration
        const currentTime = new Date();

        if (
            !booking.pickupOtp ||
            !booking.pickupOtpExpires ||
            booking.pickupOtpExpires < currentTime
        ) {
            return NextResponse.json(
                {
                    message: "OTP has expired or not generated. Please request a new OTP."
                },
                { status: 400 }
            );
        }

        // Verify OTP
        if (booking.pickupOtp !== String(otp)) {
            return NextResponse.json(
                { message: "Invalid OTP" },
                { status: 400 }
            );
        }

        // Clear OTP after successful verification
        booking.pickupOtp = undefined;
        booking.pickupOtpExpires = undefined;

        // Start ride
        booking.bookingStatus = "started";

        await booking.save();

        return NextResponse.json(
            {
                message: "Pickup OTP verified successfully",
                bookingStatus: booking.bookingStatus
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("Pickup OTP verification error:", error);

        return NextResponse.json(
            { message: "Internal Server Error" },
            { status: 500 }
        );
    }
}
