import connectDb from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { User } from "@/models/user.model";
import { Vehicle } from "@/models/vehicle.model";

export async function GET(req: NextRequest) {
    try {
        await connectDb();

        const { searchParams } = req.nextUrl;
        const latitude = Number(searchParams.get("latitude"));
        const longitude = Number(searchParams.get("longitude"));
        const vehicleType = searchParams.get("vehicleType");

        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            return NextResponse.json({ message: "coordinate not found" }, { status: 400 });
        }

        const partners = await User.find({
            role: "partner",
            isOnline: true,
            partnerStatus: "approved",
            location: {
                $near: {
                    $geometry: {
                        type: "Point",
                        coordinates: [longitude, latitude], // GeoJSON is [lng, lat]
                    },
                    $maxDistance: 10000,
                },
            },
        }).select("_id");

        const partnerIds = partners.map((p) => p._id);

        if (partnerIds.length === 0) {
            return NextResponse.json([], { status: 200 });
        }

        const vehicles = await Vehicle.find({
            owner: { $in: partnerIds },
            ...(vehicleType && { type: vehicleType }),
            status: "approved",
            isActive: true,
        }).lean();

        return NextResponse.json(vehicles, { status: 200 });
    } catch (error) {
        console.error(error);
        return NextResponse.json(
            { message: "nearby vehicle finding error" },
            { status: 500 }
        );
    }
}