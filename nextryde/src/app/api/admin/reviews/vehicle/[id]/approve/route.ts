import { auth } from "@/auth";
import connectDb from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { User } from "@/models/user.model";
import { Vehicle } from "@/models/vehicle.model";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth();

        if (!session?.user?.email || session.user.role !== "admin") {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        await connectDb();

        const vehicleId = (await context.params).id;
        const vehicle = await Vehicle.findById(vehicleId);

        if (!vehicle) {
            return NextResponse.json({ message: "Vehicle Not Found" }, { status: 404 })
        }

        if (vehicle.status === "approved") {
            return NextResponse.json({ message: "vehicle already approved" }, { status: 409 });
        }

        const partner = await User.findById(vehicle.owner);

        if (!partner) {
            return NextResponse.json({ message: "Partner Not Found" }, { status: 404 });
        }

        vehicle.status = "approved";
        vehicle.isActive = true;
        vehicle.rejectionReason = undefined;
        await vehicle.save();


        partner.partnerOnBoardingSteps = 7;
        await partner.save();

        return NextResponse.json(
            { message: "Vehicle approved successfully", vehicle },
            { status: 200 }
        );

    } catch (error) {
        console.error("Vehicle approval error:", error);

        return NextResponse.json(
            {
                message: "Vehicle approval failed",
                error: error instanceof Error
                    ? error.message
                    : String(error),
            },
            { status: 500 }
        );
    }
}