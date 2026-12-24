import { auth } from "@/auth";
import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";

import { NextRequest, NextResponse } from "next/server";


export async function POST(request: NextRequest) {
    try {
        await connectDb();
        const session = await auth();

        if (!session || !session.user?.email) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const { bookingId } = await request.json();
       
        const activeBooking = await Booking.findById(bookingId).populate("user", "name email mobileNumber").populate("driver", "name email mobileNumber")
            .populate("vehicle", "vehicleModel number type");

        return NextResponse.json(
            { activeBooking }, { status: 200 }
        );

    } catch (error) {
        console.error("Error finding active bookings:", error);
        return NextResponse.json(
            { message: "Internal Server Error" },
            { status: 500 }
        );
    }
}