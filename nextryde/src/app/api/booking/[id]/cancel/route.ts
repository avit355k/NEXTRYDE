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
                { message: "Forbidden: You do not have permission to cancel this booking" },
                { status: 403 }
            );
        }

        if (booking.bookingStatus === "cancelled") {
            return NextResponse.json(
                { message: "Booking is already cancelled" },
                { status: 400 }
            );
        }

        booking.bookingStatus = "cancelled";

        await booking.save();

        booking.bookingStatus = "cancelled";
        await booking.save();

        return NextResponse.json(
            { success: true, booking },
            { status: 200 }
        );

    } catch (error) {
        console.error("cancel booking error:", error);
        return NextResponse.json(
            { message: "Internal server error" },
            { status: 500 }
        );
    }
}