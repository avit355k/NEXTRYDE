import { auth } from "@/auth";
import connectDb from "@/lib/db";
import { PartnerBank } from "@/models/partnerBank.model";
import { PartnerDocs } from "@/models/partnerDocs.model";
import { User } from "@/models/user.model";
import { Vehicle } from "@/models/vehicle.model";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth();

        if (!session?.user?.email || session.user.role !== "admin") {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        await connectDb();

        const partnerId = (await context.params).id;
        const partner = await User.findById(partnerId);

        if (!partner || partner.role !== 'partner') {
            return NextResponse.json({ message: "Partner Not Found" }, { status: 404 })
        }

        if (partner.partnerStatus === "approved") {
            return NextResponse.json({ message: "partner already approved" }, { status: 404 });
        }

        const vehicle = await Vehicle.findOne({ owner: partner._id });
        const partnerDocs = await PartnerDocs.findOne({ owner: partner._id });
        const partnerBank = await PartnerBank.findOne({ owner: partner._id });


        if (!vehicle || !partnerDocs || !partnerBank) {
            return NextResponse.json({ message: "Partner onboarding data is incomplete" }, { status: 404 })
        }

        partner.partnerStatus = "approved";
        partner.partnerOnBoardingSteps = 4;
        partner.videoKycStatus = "pending";
        await partner.save();

        vehicle.status = "approved";
        vehicle.isActive = true;
        await vehicle.save();

        partnerDocs.status = "approved";
        partnerDocs.isActive = true;
        await partnerDocs.save();

        partnerBank.status = "verified";
        await partnerBank.save();

        return NextResponse.json({ message: "Partner Approved Successfully" }, { status: 200 });

    } catch (error) {
        console.error(error);
        return NextResponse.json({ message: `partner approve error ${error}` }, { status: 500 });
    }
}