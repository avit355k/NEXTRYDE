import { NextRequest, NextResponse } from "next/server";

import connectDb from "@/lib/db";
import { User } from "@/models/user.model";


export async function POST(req: NextRequest) {
    try {

        const { email, otp } = await req.json();

        if (!email || !otp) {
            return NextResponse.json(
                { message: "Email and OTP are required" },
                { status: 400 }
            );
        }
        await connectDb();

        let user = await User.findOne({ email });

        if (!user) {
            return NextResponse.json(
                { message: "User does not exist" },
                { status: 404 }
            );
        }

        if (user.isEmailVerified) {
            return NextResponse.json(
                { message: "Email is already verified" },
                { status: 400 }
            );
        }

        if (!user.otp || !user.otpExpiresAt) {
            return NextResponse.json(
                { message: "No OTP found. Please request a new OTP." },
                { status: 400 }
            );
        }

        if (user.otpExpiresAt < new Date()) {
            return NextResponse.json(
                { message: "OTP has expired. Please request a new OTP." },
                { status: 400 }
            );
        }


        if (user.otp !== otp) {
            return NextResponse.json(
                { message: "Invalid OTP" },
                { status: 400 }
            );
        }

        user.isEmailVerified = true;
        user.otp = undefined;
        user.otpExpiresAt = undefined;

        await user.save();

        return NextResponse.json(
            { message: "Email verified successfully", },
            { status: 200 }
        );
    } catch (error) {
        console.error("Verify email error:", error);

        return NextResponse.json(
            { message: "Internal server error" },
            { status: 500 }
        );
    }
}