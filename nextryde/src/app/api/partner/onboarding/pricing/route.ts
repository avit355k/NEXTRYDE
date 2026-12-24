import { auth } from "@/auth";
import uploadOnCloudinary from "@/lib/cloudinary";
import connectDb from "@/lib/db";
import { User } from "@/models/user.model";
import { Vehicle } from "@/models/vehicle.model";
import { NextRequest, NextResponse } from "next/server";

// Returns a number, or null if the field is missing/empty, or NaN if invalid
const parseAmount = (value: FormDataEntryValue | null): number | null => {
    if (value === null || typeof value !== "string" || value.trim() === "") return null;
    return Number(value);
};

export async function POST(request: NextRequest) {
    try {
        await connectDb();
        const session = await auth();

        if (!session || !session.user?.email) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const partner = await User.findOne({ email: session.user.email });
        if (!partner) {
            return NextResponse.json({ message: "User not found" }, { status: 404 });
        }

        const vehicle = await Vehicle.findOne({ owner: partner._id });
        if (!vehicle) {
            return NextResponse.json({ message: "Vehicle not found" }, { status: 404 });
        }

        const formData = await request.formData();

        const image = formData.get("image");
        const baseFare = parseAmount(formData.get("baseFare"));
        const pricePerKM = parseAmount(formData.get("pricePerKM"));
        const waitingCharge = parseAmount(formData.get("waitingCharge"));

        // Reject values that were sent but aren't valid non-negative numbers
        const invalid = [baseFare, pricePerKM, waitingCharge].some(
            (n) => n !== null && (!Number.isFinite(n) || n < 0)
        );
        if (invalid) {
            return NextResponse.json(
                { message: "Prices must be valid non-negative numbers" },
                { status: 400 }
            );
        }

        let updated = false;
        if (image instanceof File && image.size > 0) {
            const uploadResult = await uploadOnCloudinary(
                image,
                "vehicle-images"
            );

            if (!uploadResult) {
                return NextResponse.json(
                    { message: "Image upload failed" },
                    { status: 500 }
                );
            }

            vehicle.imageUrl = uploadResult.url;
            updated = true;
        }

        if (baseFare !== null) {
            vehicle.baseFare = baseFare;
            updated = true;
        }
        if (pricePerKM !== null) {
            vehicle.pricePerKM = pricePerKM;
            updated = true;
        }
        if (waitingCharge !== null) {
            vehicle.waitingCharge = waitingCharge;
            updated = true;
        }

        if (!updated) {
            return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
        }

        vehicle.status = "pending";
        vehicle.rejectionReason = undefined;
        await vehicle.save();

        partner.partnerOnBoardingSteps = 6;
        await partner.save();

        return NextResponse.json(
            { message: "Price submitted successfully" },
            { status: 201 }
        );
    } catch (error) {
        console.error("Pricing error:", error);
        return NextResponse.json({ message: "Internal server error" }, { status: 500 });
    }
}

export async function GET() {
    try {
        await connectDb();

        const session = await auth();

        if (!session?.user?.email) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const partner = await User.findOne({
            email: session.user.email,
        }).select("_id");

        if (!partner) {
            return NextResponse.json(
                { message: "User not found" },
                { status: 404 }
            );
        }

        const vehicle = await Vehicle.findOne({
            owner: partner._id,
        }).select(
            "type vehicleModel number imageUrl baseFare pricePerKM waitingCharge status rejectionReason isActive"
        );

        if (!vehicle) {
            return NextResponse.json(
                { message: "Vehicle not found" },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                message: "Vehicle pricing fetched successfully",
                vehicle,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Get pricing error:", error);

        return NextResponse.json(
            { message: "Internal server error" },
            { status: 500 }
        );
    }
}