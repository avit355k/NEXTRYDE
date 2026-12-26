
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

        if (session.user.role !== "partner") {
            return NextResponse.json(
                { message: "Forbidden" },
                { status: 403 }
            );
        }

        const { id } = await context.params;
        const booking = await Booking.findById(id);

        if (!booking || booking.bookingStatus !== "requested") {
            return NextResponse.json(
                { message: "Internal Server Error" },
                { status: 400 }
            );
        }

        booking.bookingStatus = "rejected";
        booking.paymentDeadline = "";

        await booking.save();

        return NextResponse.json(
            { success: true, booking },
            { status: 200 }
        );

    } catch (error) {
        console.error("reject booking error:", error);
        return NextResponse.json(
            { message: "Reject booking error" },
            { status: 500 }
        );
    }
}