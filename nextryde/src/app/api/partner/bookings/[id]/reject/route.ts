
import { auth } from "@/auth";
import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import axios from "axios";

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

        // Notify customer through Socket.IO
        try {
            const userId = booking.user.toString();
            await axios.post(
                `${process.env.SOCKET_SERVER_URL}/emit`,
                {
                    event: "reject-booking",
                    userId,
                    data: {
                        bookingId: booking._id.toString(),
                        bookingStatus: booking.bookingStatus,
                        paymentDeadline: booking.paymentDeadline,
                    },
                },
                {
                    headers: {
                        "x-socket-secret": process.env.SOCKET_EMIT_SECRET,
                    },
                    timeout: 5000,
                }
            );

            console.log("Reject booking notification sent to:", userId);
        } catch (socketError: any) {
            console.error(
                "Socket notification failed:",
                socketError.response?.data || socketError.message
            );
        }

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