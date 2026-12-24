import { auth } from "@/auth";
import connectDb from "@/lib/db";
import { User } from "@/models/user.model";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    try {
        await connectDb();

        const session = await auth();

        if (!session || !session.user) {
            return NextResponse.json(
                { message: "User is not Authenticated" },
                { status: 401 }
            )
        };

        const user = await User.findOne({ email: session.user.email })
            .select("-password -otp -otpExpiresAt");

        if (!user) {
            return NextResponse.json(
                { message: "User not found" },
                { status: 404 }
            )
        };

        return NextResponse.json(
            user,
            { status: 200 }
        )

    } catch (error) {
        console.error(error);
        return NextResponse.json(
            { message: `got an error : ${error}` },
            { status: 500 }
        );
    }
}