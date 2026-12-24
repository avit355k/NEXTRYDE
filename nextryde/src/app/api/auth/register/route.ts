import { NextRequest, NextResponse } from "next/server";
import connectDb from "@/lib/db";
import { User } from "@/models/user.model";

import bcrypt from "bcryptjs";
import { sendMail } from "@/lib/sendMail";

export async function POST(req: NextRequest) {
    try {
        const { name, email, password } = await req.json();

        await connectDb();

        let user = await User.findOne({ email });

        if (user && user.isEmailVerified) {
            return NextResponse.json(
                { message: "Email already exists" },
                { status: 400 }
            );
        }

        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        const otpExpiresAt = new Date(
            Date.now() + 10 * 60 * 1000
        );

        if (password.length < 6) {
            return NextResponse.json(
                { message: "Password must be at least 6 characters long" },
                { status: 400 }
            );
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        if (user && !user.isEmailVerified) {
            user.name = name;
            user.password = hashedPassword;
            user.otp = otp;
            user.otpExpiresAt = otpExpiresAt;

            await user.save();
        } else {
            user = await User.create({ name, email, password: hashedPassword, otp, otpExpiresAt });
        }

        await sendMail({
            to: email,
            subject: "Your OTP for Email Verification",
            html: `
                 <h2>Your Email Verification OTP is:</h2>
                 <h1>${otp}</h1>
                 <p>This OTP will expire in 10 minutes.</p>`,
        });

        return NextResponse.json(
            user, { status: 201 }
        );

    } catch (error) {
        console.error("Error registering user:", error);
        return NextResponse.json(
            { message: "Error registering user" },
            { status: 500 }
        );
    }
}