
import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import { auth } from "@/auth";
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(req: NextRequest) {
    try {
        await connectDb();

        const session = await auth();

        if (!session?.user?.id) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature, } = await req.json();

        if (!bookingId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return NextResponse.json(
                { message: "Missing payment details" },
                { status: 400 }
            );
        }

        const booking = await Booking.findOne({
            _id: bookingId,
            user: session.user.id,
        });

        if (!booking) {
            return NextResponse.json(
                { message: "Booking not found" },
                { status: 404 }
            );
        }

        if (booking.paymentStatus === "paid") {
            return NextResponse.json({
                success: true,
                message: "Payment already verified",
            });
        }

        const secret = process.env.RAZORPAY_KEY_SECRET;

        if (!secret) {
            throw new Error("Razorpay secret is missing");
        }

        const generatedSignature = crypto
            .createHmac("sha256", secret)
            .update(
                `${razorpay_order_id}|${razorpay_payment_id}`
            )
            .digest("hex");

        const received = Buffer.from(razorpay_signature, "hex");
        const generated = Buffer.from(generatedSignature, "hex");

        const isAuthentic =
            received.length === generated.length &&
            crypto.timingSafeEqual(received, generated);

        if (!isAuthentic) {
            return NextResponse.json(
                { message: "Payment verification failed" },
                { status: 400 }
            );
        }

        const adminCommision = booking.fare * 0.10;
        const partnerAmount = booking.fare - adminCommision;

        booking.adminCommission = adminCommision;
        booking.partnerAmount = partnerAmount;
        booking.paymentStatus = "paid";
        booking.bookingStatus = "confirmed";

        await booking.save();

        return NextResponse.json({
            success: true,
            message: "Payment verified successfully",
            booking,
        });

    } catch (error) {
        console.error("Payment verification error:", error);

        return NextResponse.json(
            { message: "Payment verification failed" },
            { status: 500 }
        );
    }
}
