import connectDb from "@/lib/db";
import { sendMail } from "@/lib/sendMail";
import Booking from "@/models/booking.model";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    try {
        await connectDb();
        const { bookingId } = await req.json();

        const booking = await Booking.findById(bookingId).populate("user", "-password -otp -otpExpiresAt");

        if (!booking) {
            return NextResponse.json({ message: "booking not found" }, { status: 400 })
        }
        const populatedUser = booking.user as unknown as { email?: string } | null;
        const email = populatedUser?.email;

        if (!email) {
            return NextResponse.json({ message: "user email not found" }, { status: 400 });
        }
        const otp = Math.floor(1000 + Math.random() * 9000).toString();

        const otpExpiresAt = new Date(
            Date.now() + 5 * 60 * 1000
        );

        booking.pickupOtp = otp;
        booking.pickupOtpExpires = otpExpiresAt;

        await booking.save();

        await sendMail({
            to: email,
            subject: "Your OTP for Pick UP - NextRyde",
            html: `
        <div style="font-family: Arial, Helvetica, sans-serif; color: #1B1B1B; background-color: #ffffff; padding: 16px 0;">
            <h2 style="font-size: 16px; font-weight: 400; color: #444444; margin: 0 0 18px 0;">Your pick up OTP:</h2>
           
            <h1 style="font-size: 32px; font-weight: 700; color: #29AB87; letter-spacing: 1px; margin: 0 0 18px 0;">${otp}</h1>
            
            <p style="font-size: 14px; color: #444444; margin: 0;">This OTP will expire in 5 minutes.</p>
        </div>
    `,
        });

        return NextResponse.json({ message: "pick up otp send successfully" }, { status: 201 });

    } catch (error) {
        console.error(error);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}