
import { auth } from "@/auth";
import connectDb from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { Vehicle } from "@/models/vehicle.model";

export async function PATCH(req: NextRequest,context: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth();

        if (!session?.user?.email || session.user.role !== "admin") {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        await connectDb();

        const { id: vehicleId } = await context.params;

        if (!mongoose.isValidObjectId(vehicleId)) {
            return NextResponse.json(
                { message: "Invalid vehicle ID" },
                { status: 400 }
            );
        }
        let body: { rejectionReason?: unknown };

        try {
            body = await req.json();
        } catch {
            return NextResponse.json(
                { message: "Invalid request body" },
                { status: 400 }
            );
        }

        const { rejectionReason } = body;

        if (
            typeof rejectionReason !== "string" ||
            !rejectionReason.trim()
        ) {
            return NextResponse.json(
                { message: "Rejection reason is required" },
                { status: 400 }
            );
        }

        const trimmedReason = rejectionReason.trim();

        if (trimmedReason.length > 500) {
            return NextResponse.json(
                { message: "Rejection reason cannot exceed 500 characters" },
                { status: 400 }
            );
        }

        const vehicle = await Vehicle.findById(vehicleId);

        if (!vehicle) {
            return NextResponse.json(
                { message: "Vehicle not found" },
                { status: 404 }
            );
        }
        if (vehicle.status === "rejected") {
            return NextResponse.json(
                { message: "Vehicle is already rejected" },
                { status: 409 }
            );
        }

        if (vehicle.status === "approved") {
            return NextResponse.json(
                {
                    message:
                        "Approved vehicle cannot be rejected from this endpoint",
                },
                { status: 409 }
            );
        }

        vehicle.status = "rejected";
        vehicle.isActive = false;
        vehicle.rejectionReason = trimmedReason;

        await vehicle.save();

        return NextResponse.json(
            {
                message: "Vehicle rejected successfully",
                vehicle: {
                    id: vehicle._id.toString(),
                    status: vehicle.status,
                    isActive: vehicle.isActive,
                    rejectionReason: vehicle.rejectionReason,
                },
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Vehicle rejection API error:", error);

        return NextResponse.json(
            { message: "Internal server error while rejecting vehicle" },
            { status: 500 }
        );
    }
}

