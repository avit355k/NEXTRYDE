import { auth } from "@/auth";
import connectDb from "@/lib/db";
import { User } from "@/models/user.model";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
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

        const roomId = `kyc-${partner._id}-${Date.now()}`
        partner.videoKycRoomId = roomId;
        partner.videoKycStatus = "in_progress";

        partner.partnerOnBoardingSteps = 4;

        await partner.save();

        return NextResponse.json({ roomId });

    } catch (error) {
        console.error(error);
        return NextResponse.json({ message: `partner get error ${error}` }, { status: 500 });
    }
}