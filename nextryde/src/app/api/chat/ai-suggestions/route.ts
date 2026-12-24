
import connectDb from "@/lib/db";
import ChatMessage from "@/models/chatMessage.model";
import axios from "axios";
import { NextRequest, NextResponse } from "next/server";


const geminiUrl = process.env.GEMINI_API_URL;
const geminiKey = process.env.GEMINI_API_KEY;

export async function POST(req: NextRequest) {
    try {
        await connectDb();

        const { lastMessage, role } = await req.json();

        const prompt = `
                       You are an AI quick-reply suggestion system for a vehicle booking application.

                       Generate exactly 6 short, natural, human-like replies based on the following information.

                       ROLE: ${role}
                       RECENT_MESSAGE: ${lastMessage}

                       Rules:
                       1. Return exactly 6 suggestions.
                       2. Each suggestion must contain 3-12 words.
                       3. Match the conversation context and tone.
                       4. DRIVER replies must sound professional, polite, and helpful.
                       5. USER replies must sound natural and realistic.
                       6. Avoid repetitive or similar suggestions.
                       7. Make suggestions relevant to the latest message.
                       8. Do not generate irrelevant greetings.
                       9. Return ONLY valid JSON without Markdown.

                       Required JSON format:
                       {
                         "suggestions": [
                           "Reply 1",
                           "Reply 2",
                           "Reply 3",
                           "Reply 4",
                           "Reply 5",
                           "Reply 6"
                         ]
                       }
                       `;

        if (!geminiUrl || !geminiKey) {
            throw new Error("Gemini environment variables are missing");
        }

        const response = await axios.post(
            `${geminiUrl}?key=${geminiKey}`,
            {
                contents: [{
                    parts: [{ text: prompt }]
                }],
                generationConfig: {
                    responseMimeType: "application/json",
                    temperature: 0.7
                }
            },
            {
                headers: {
                    "Content-Type": "application/json"
                }
            }
        );

        const result =
            response.data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!result) {
            throw new Error("Empty response from Gemini");
        }

        const parsedResult = JSON.parse(result);

        const suggestions = parsedResult.suggestions;

        return NextResponse.json({
            success: true,
            suggestions
        });

    } catch (error) {
        if (axios.isAxiosError(error)) {
            console.error(
                "Gemini API Error:",
                error.response?.status,
                error.response?.data
            );
        } else {
            console.error("API Route Error:", error);
        }

        return NextResponse.json({
            success: false,
            error: "Failed to send message"
        }, { status: 500 });
    }
}
