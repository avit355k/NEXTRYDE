import { auth } from "@/auth";
import connectDb from "@/lib/db";
import { User } from "@/models/user.model";
import { Vehicle } from "@/models/vehicle.model";
import { NextRequest, NextResponse } from "next/server";

const VEHICLE_REGEX = /^[A-Z]{2}[0-9]{2}[A-Z]{1,2}[0-9]{4}$/;

export async function POST(request: NextRequest) {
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

        const body = await request.json();

        const type = body.type;
        const vehicleModel = body.vehicleModel?.trim();
        const number = body.number?.trim().toUpperCase();

        if (!type || !vehicleModel || !number) {
            return NextResponse.json({ message: "Missing required fields" }, { status: 400 });
        }
        // Vehicle number validation
        if (!VEHICLE_REGEX.test(number)) {
            return NextResponse.json({ message: "Invalid vehicle number format" }, { status: 400 });
        }

        // Find existing vehicle belonging to this user
        let vehicle = await Vehicle.findOne({ owner: user._id });

        if (vehicle) {
            // If registration number is being changed,
            // check whether another vehicle already uses it.
            if (vehicle.number !== number) {
                const duplicateNumber = await Vehicle.findOne({ number, _id: { $ne: vehicle._id }, })
                if (duplicateNumber) {
                    return NextResponse.json({ message: "Vehicle number already exists" }, { status: 400 });
                }
            }

            vehicle.type = type;
            vehicle.vehicleModel = vehicleModel;
            vehicle.number = number;

            vehicle.status = "pending";

            await vehicle.save();

            if (user.partnerOnBoardingSteps < 1) {
                user.partnerOnBoardingSteps = 1;
                await user.save();
            }

            return NextResponse.json({ message: "Vehicle updated successfully", vehicle }, { status: 200 });
        }
        // Create new vehicle
        vehicle = await Vehicle.create({
            owner: user._id,
            type,
            vehicleModel,
            number,
            status: "pending",
            isActive: false,
        });

        // Complete vehicle onboarding step
        if (user.partnerOnBoardingSteps < 1) {
            user.partnerOnBoardingSteps = 1;

        }
        user.role = "partner";
        user.partnerStatus = "pending";

        await user.save();

        return NextResponse.json({ message: "Vehicle added successfully", vehicle }, { status: 201 });

    } catch (error) {
        console.error("Vehicle POST API error:", error);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}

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

        const vehicle = await Vehicle.findOne({ owner: user._id });

        return NextResponse.json(
            {
                message: vehicle ? "Vehicle found" : "No vehicle found",
                vehicle: vehicle ?? null,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error connecting to database:", error);
        return NextResponse.json(
            { message: "Internal Server Error" },
            { status: 500 }
        );
    }
}