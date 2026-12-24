import connectDb from '@/lib/db';
import razorpay from '@/lib/razorpay';
import Booking from '@/models/booking.model';
import { NextRequest, NextResponse } from 'next/server';


export async function POST(req: NextRequest) {
    try {
        await connectDb();
        const { bookingId } = await req.json();

        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return NextResponse.json({ message: "no booking found" }, { status: 400 })
        }

        const amount = Math.round(Number(booking.fare) * 100);

        if (!Number.isSafeInteger(amount) || amount <= 0) {
            return NextResponse.json(
                { message: "Invalid booking amount" },
                { status: 400 }
            );
        }

        const order = await razorpay.orders.create({
            amount,
            currency: "INR",
            receipt: booking._id.toString(),
        });

        booking.bookingStatus = "awaiting_payment";
        await booking.save();

        return NextResponse.json(
            {
                orderId: order.id,
                amount: order.amount
            },
            { status: 200 }
        )

    } catch (error) {
        console.error(error);
        return NextResponse.json({ message: `payment create error: ${error}` }, { status: 400 })
    }

}