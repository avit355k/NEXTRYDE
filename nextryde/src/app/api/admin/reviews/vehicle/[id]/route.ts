import { auth } from "@/auth";
import connectDb from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

import { Vehicle } from "@/models/vehicle.model";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth();

        if (!session?.user?.email || session.user.role !== "admin") {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        await connectDb();

        const vehicleId = (await context.params).id;
        const vehicle = await Vehicle.findById(vehicleId).populate("owner", "name email");

        if (!vehicle) {
            return NextResponse.json({ message: "Vehicle Not Found" }, { status: 404 })
        }

        return NextResponse.json({
            Vehicle: vehicle,
        }, { status: 200 })

    } catch (error) {
        console.error(error);
        return NextResponse.json({ message: `vehicle get error ${error}` }, { status: 500 });
    }
}