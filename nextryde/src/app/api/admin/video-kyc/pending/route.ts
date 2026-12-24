import { auth } from "@/auth";
import connectDb from "@/lib/db";
import { User } from "@/models/user.model";
import { NextResponse } from "next/server";

export async function GET() {
    try {
        await connectDb();

        const session = await auth();

        if (!session?.user?.email || session.user.role !== "admin") {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const partners = await User.find({
            role: "partner",
            videoKycStatus: {
                $in: ["pending", "in_progress", "not_required"],
            },
        })
            .select(
                "name email mobileNumber partnerStatus videoKycStatus videoKycRoomId videoKycRejectionReason createdAt"
            )
            .sort({ createdAt: -1 });

        return NextResponse.json(
            partners,
            { status: 200 }
        );

    } catch (error) {
        console.error("Partner KYC GET error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Failed to fetch partner KYC data",
            },
            { status: 500 }
        );
    }
}