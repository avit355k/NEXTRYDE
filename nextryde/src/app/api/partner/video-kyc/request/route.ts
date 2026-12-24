import { auth } from "@/auth";
import connectDb from "@/lib/db";
import { User } from "@/models/user.model";
import { NextResponse } from "next/server";

export async function POST() {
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

        if (partner.videoKycStatus !== "rejected") {
            return NextResponse.json({ message: "You can't send Video Kyc request at this time" }, { status: 401 })
        }

        partner.videoKycStatus = "pending"
        partner.videoKycRejectionReason = undefined
        partner.videoKycRoomId = undefined

        await partner.save();

        return NextResponse.json({ message: "success:true" },
            { status: 201 }
        );

    } catch (error) {
        console.error("Error connecting to database:", error);
        return NextResponse.json(
            { message: `video kyc request error: ${error}` },
            { status: 400 }
        );
    }
}