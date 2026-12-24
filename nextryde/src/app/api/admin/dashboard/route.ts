import { auth } from "@/auth";
import connectDb from "@/lib/db";
import { User } from "@/models/user.model";
import { Vehicle } from "@/models/vehicle.model";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {

    try {
        await connectDb();
        const session = await auth();

        if (!session?.user?.email || session.user.role !== "admin") {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const totalPartners = await User.countDocuments({ role: 'partner' });
        const totalPendingPartners = await User.countDocuments({ role: 'partner', partnerStatus: 'pending' });
        const totalApprovedPartners = await User.countDocuments({ role: 'partner', partnerStatus: 'approved' });
        const totalRejectedPartners = await User.countDocuments({ role: 'partner', partnerStatus: 'rejected' });

        const pendingPartnerUsers = await User.find({
            role: 'partner',
            partnerStatus: 'pending',
            partnerOnBoardingSteps: { $gte: 3 }
        });

        const partnerIds = pendingPartnerUsers.map((p) => p._id);
        const partnerVehicles = await Vehicle.find({
            owner: { $in: partnerIds }
        });

        const vehicleTypeMap = new Map(
            partnerVehicles.map((v) => [String(v.owner), v.type])
        );

        const pendingPartnerReviews = pendingPartnerUsers.map((p) => ({
            _id: p._id,
            name: p.name,
            email: p.email,
            vehicleType: vehicleTypeMap.get(String(p._id))
        }));

        const pendingVehicles = await Vehicle.find({
            status: 'pending',
        }).populate("owner", "name email");

        return NextResponse.json({
            stats: {
                totalPartners,
                totalPendingPartners,
                totalApprovedPartners,
                totalRejectedPartners
            },
            pendingPartnerReviews,
            pendingVehicles
        }, { status: 200 });
    } catch (error) {
        console.error("Admin dashboard error:", error);
        return NextResponse.json({
            message: `admin dashboard error ${error}`
        }, { status: 500 });
    }
}