import { auth } from "@/auth";
import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import { User } from "@/models/user.model";
import { Vehicle } from "@/models/vehicle.model";

import { NextRequest, NextResponse } from "next/server";


export async function GET(request: NextRequest) {
    try {
        await connectDb();
        const session = await auth();

        if (!session || !session.user?.email) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const user = await User.findOne({ email: session.user.email });
        if (!user) {
            return NextResponse.json({ message: "User not found" }, { status: 404 });
        }


        const bookings = await Booking.find({ user: user._id })
            .populate({ path: "user", model: User, select: "-password" })
            .populate({ path: "driver", model: User, select: "-password" })
            .populate({ path: "vehicle", model: Vehicle })
            .sort({ createdAt: -1 })
            .lean();

        return NextResponse.json(
            { bookings }, { status: 200 }
        );

    } catch (error) {
        console.error("Error finding users bookings:", error);
        return NextResponse.json(
            { message: "Internal Server Error" },
            { status: 500 }
        );
    }
}