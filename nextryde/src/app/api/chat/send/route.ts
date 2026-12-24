import connectDb from "@/lib/db";
import ChatMessage from "@/models/chatMessage.model";
import { NextRequest, NextResponse } from "next/server";


export async function POST(req: NextRequest) {
    try {
        await connectDb();
        const { bookingId, sender, text } = await req.json();

        if (!bookingId || !sender || !text?.trim()) {
            return NextResponse.json(
                { error: "Booking ID, sender and message are required" },
                { status: 400 }
            );
        }

        if (!["user", "driver"].includes(sender)) {
            return NextResponse.json(
                { error: "Invalid sender" },
                { status: 400 }
            );
        }

        if (text.trim().length > 1000) {
            return NextResponse.json(
                { error: "Message is too long" },
                { status: 400 }
            );
        }

        const msg = await ChatMessage.create({
            bookingId,
            sender,
            text: text.trim()
        })
        return NextResponse.json({ message: "Message sent successfully", msg }, { status: 201 });

    } catch (error) {
        console.error("Send message error:", error);

        return NextResponse.json({
            success: false,
            error: "Failed to send message"
        }, { status: 500 });
    }
}