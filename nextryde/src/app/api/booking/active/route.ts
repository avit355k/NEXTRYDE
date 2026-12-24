import { auth } from "@/auth";
import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import { User } from "@/models/user.model";


import { NextRequest, NextResponse } from "next/server";

const ACTIVE_BOOKING_STATUSES = [
    "requested",
    "awaiting_payment",
    "confirmed",
    "started",
];

export async function GET(req: NextRequest) {
    try {
        await connectDb();
        const session = await auth();

        if (!session?.user?.id) {
            return NextResponse.json(
                { message: "Unauthorized", booking: null },
                { status: 401 }
            );
        }
        const user = await User.findOne({ email: session.user.email });

        const booking = await Booking.findOne({
            user: user._id,
            bookingStatus: { $in: ACTIVE_BOOKING_STATUSES },
        }).sort({ createdAt: -1 })
            .lean();


        if (!booking) {
            return NextResponse.json(
                { booking: "idle", message: "No active booking found" },
                { status: 200 }
            );
        }

        return NextResponse.json(
            { success: true, booking },
            { status: 200 }
        );

    } catch (error) {
        console.error("Fetch active booking error:", error);

        return NextResponse.json(
            { message: "Failed to fetch active booking" },
            { status: 500 }
        );
    }
}