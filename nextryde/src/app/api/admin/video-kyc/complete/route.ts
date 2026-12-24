import { auth } from "@/auth";
import connectDb from "@/lib/db";
import { User } from "@/models/user.model";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    try {
        await connectDb();

        const session = await auth();

        if (!session?.user?.email || session.user.role !== "admin") {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const { roomId, action, reason } = await req.json();

        if (!roomId) {
            return NextResponse.json({ message: "roomid is required" }, { status: 404 })
        };

        if (action !== "approved" && action !== "rejected") {
            return NextResponse.json(
                { message: "Invalid action" },
                { status: 400 }
            );
        }

        const partner = await User.findOne({
            videoKycRoomId: roomId,
            role: "partner"
        });

        if (!partner) {
            return NextResponse.json({ message: "partner not found" }, { status: 400 });
        };

        if (action === "approved") {
            partner.videoKycStatus = "approved",
                partner.videoKycRejectionReason = undefined,
                partner.partnerOnBoardingSteps = 5
        }

        if (action === "rejected") {
            if (
                !reason ||
                typeof reason !== "string" ||
                !reason.trim()
            ) {
                return NextResponse.json(
                    { message: "Rejection reason is required" },
                    { status: 400 }
                );
            }

            partner.videoKycStatus = "rejected";
            partner.videoKycRejectionReason = reason.trim();

            // Keep partner at KYC step
            partner.partnerOnBoardingSteps = 4;
        }

        await partner.save();

        return NextResponse.json(
            {
                success: true,
                message:
                    action === "approved"
                        ? "Video KYC approved successfully"
                        : "Video KYC rejected successfully",
                videoKycStatus: partner.videoKycStatus,
                onboardingStep: partner.partnerOnBoardingSteps,
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("Partner KYC completion error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Failed to complete Video KYC",
            },
            { status: 500 }
        );
    }
}