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

        const { rejectionReason } = await req.json();

        // Validate rejection reason
        if (!rejectionReason || typeof rejectionReason !== "string") {
            return NextResponse.json(
                { message: "Rejection reason is required" },
                { status: 400 }
            );
        }

        if (partner.partnerStatus === "rejected") {
            return NextResponse.json({ message: "partner already rejected" }, { status: 400 });
        }
        if (partner.partnerStatus === "approved") {
            return NextResponse.json(
                { message: "Approved partner cannot be rejected from this endpoint" },
                { status: 400 }
            );
        }

        const vehicle = await Vehicle.findOne({ owner: partner._id });
        const partnerDocs = await PartnerDocs.findOne({ owner: partner._id });
        const partnerBank = await PartnerBank.findOne({ owner: partner._id });


        partner.partnerStatus = "rejected";
        partner.rejectionReason = rejectionReason.trim();
        partner.partnerOnBoardingSteps = 4;

        await partner.save();

        if (vehicle) {
            vehicle.status = "rejected";
            vehicle.isActive = false;
            await vehicle.save();
        }

        if (partnerDocs) {
            partnerDocs.status = "rejected";
            partnerDocs.isActive = false;
            await partnerDocs.save();
        }

        if (partnerBank) {
            partnerBank.status = "not_added";
            await partnerBank.save();
        }

        return NextResponse.json(
            {
                message: "Partner rejected successfully",
                partnerId: partner._id,
                partnerStatus: partner.partnerStatus,
                rejectionReason: partner.rejectionReason,
            },
            { status: 200 }
        );

    } catch (error) {
        console.error(error);
        return NextResponse.json({ message: `Partner rejection error ${error}` }, { status: 500 });
    }
}