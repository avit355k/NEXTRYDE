import connectDb from "@/lib/db";
import ChatMessage from "@/models/chatMessage.model";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    try {
        await connectDb();
        const bookingId = req.nextUrl.searchParams.get("bookingId");
        
        if (!bookingId) {
            return NextResponse.json({ error: "Missing bookingId parameter" }, { status: 400 });
        }
        const messages = await ChatMessage.find({ bookingId }).sort({ timestamp: 1 }).lean();
        
        return NextResponse.json({ messages }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 });
    }
}