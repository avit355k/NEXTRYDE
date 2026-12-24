import { auth } from "@/auth";
import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";

import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    try {

        await connectDb();
        const session = await auth();

        if (!session?.user?.id) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const { id } = await context.params;
        const booking = await Booking.findById(id);

        if (!booking) {
            return NextResponse.json(
                { message: "Booking not found" },
                { status: 404 }
            );
        }

        if (booking.user.toString() !== session.user.id) {
            return NextResponse.json(
                { message: "Forbidden: You do not have permission to confirm this booking" },
                { status: 403 }
            );
        }

        if (booking.paymentStatus === "paid") {
            return NextResponse.json(
                { message: "Booking has already been paid online" },
                { status: 400 }
            );
        }

        booking.paymentStatus = "cash";
        booking.bookingStatus = "confirmed";

        await booking.save();

        return NextResponse.json({
            success: true,
            message: "Cash booking confirmed",
            booking,
        });

    } catch (error) {
        console.error("Cash payment error:", error);

        return NextResponse.json(
            { message: "Unable to confirm cash booking" },
            { status: 500 }
        );
    }
}