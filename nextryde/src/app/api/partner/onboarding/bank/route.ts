import { NextRequest, NextResponse } from "next/server";
import connectDb from "@/lib/db";
import { auth } from "@/auth";

import { User } from "@/models/user.model";
import { PartnerBank } from "@/models/partnerBank.model";

const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_NUMBER_REGEX = /^\d{9,18}$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/;

export async function POST(request: NextRequest) {
    try {
        await connectDb();
        const session = await auth();

        if (!session || !session.user?.email) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const user = await User.findOne({ email: session.user.email });
        if (!user) {
            return NextResponse.json({ message: "User not found" }, { status: 404 });
        }

        const body = await request.json();
        const {
            accountHolderName,
            bankAccountNumber,
            ifscCode,
            mobileNumber,
            upiId,
        } = body;

        const accountHolder = accountHolderName?.trim().toUpperCase();
        const accountNumber = bankAccountNumber?.trim();
        const ifsc = ifscCode?.trim().toUpperCase();
        const mobile = mobileNumber?.replace(/\D/g, "");
        const upi = upiId?.trim();

        if (!accountHolder || !accountNumber || !ifsc || !mobile) {
            return NextResponse.json({ message: "Missing required fields" }, { status: 400 });
        }


        //AccoutHolder name validation
        if (accountHolder.length < 3) {
            return NextResponse.json({ message: "Account Holder name must be atleast 3 character" }, { status: 400 })
        }
        //AccountNumber Validation
        if (!ACCOUNT_NUMBER_REGEX.test(accountNumber)) {
            return NextResponse.json({ message: "Account number must contain 9 to 18 digits" }, { status: 400 })
        }
        //IFSC code validation
        if (!IFSC_REGEX.test(ifsc)) {
            return NextResponse.json({ message: "Invalid IFSC code format" }, { status: 400 });
        }
        //mobile number validation
        if (!MOBILE_REGEX.test(mobile)) {
            return NextResponse.json({ message: "Please enter a valid 10-digit Indian mobile number" }, { status: 400 })
        }

        //upi validation
        if (upi && !UPI_REGEX.test(upi)) {
            return NextResponse.json({ message: "Invalid UPI ID format" }, { status: 400 })
        }

        const updateData: Record<string, unknown> = {
            accountholder: accountHolder,
            accountNumber: accountNumber,
            ifsc: ifsc,
            status: "added",
        };

        // Add UPI only if provided
        if (upi) {
            updateData.upi = upi;
        }

        const updateOperation: { $set: Record<string, unknown>; $unset?: Record<string, number>; } = {
            $set: updateData,
        };

        // If UPI was removed/left empty,
        // remove existing UPI from database.
        if (!upi) {
            updateOperation.$unset = {
                upi: 1,
            };
        }

        const partnerBank = await PartnerBank.findOneAndUpdate(
            { owner: user._id },
            updateOperation,
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );

        user.mobileNumber = mobile;

        if (user.partnerOnBoardingSteps < 3) {
            user.partnerOnBoardingSteps = 3;
        }


        await user.save();

        // Safe response
        const safePartnerBank = {
            id: partnerBank._id,
            accountholder: partnerBank.accountholder,
            accountNumber: `******${partnerBank.accountNumber.slice(-4)}`,
            ifsc: partnerBank.ifsc,
            status: partnerBank.status,
            upi: partnerBank.upi ?? null,
            mobileNumber: user.mobileNumber
        };


        return NextResponse.json({ message: "Bank details added successfully", partnerBank: safePartnerBank },
            { status: 201 }
        );


    } catch (error: any) {
        console.error("Error in POST /api/partner/onboarding/bank:", error);
        //duplicate account number error
        if (error.code === 11000 && error.keyPattern && error.keyPattern.accountNumber) {
            return NextResponse.json({ message: "Account number already exists" }, { status: 409 });
        }
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        await connectDb();
        const session = await auth();

        if (!session || !session.user?.email) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const user = await User.findOne({ email: session.user.email });
        if (!user) {
            return NextResponse.json({ message: "User not found" }, { status: 404 });
        }

        const partnerBank = await PartnerBank.findOne({ owner: user._id });

        if (!partnerBank) {
            return NextResponse.json({
                message: "Bank details not found",
                partnerBank: null
            },
            { status: 200 });
        }

        // Safe response
        const safePartnerBank = {
            id: partnerBank._id,
            accountholder: partnerBank.accountholder,
            accountNumber: partnerBank.accountNumber,
            ifsc: partnerBank.ifsc,
            status: partnerBank.status,
            upi: partnerBank.upi ?? null,
            mobileNumber: user.mobileNumber ?? null,
        };
        return NextResponse.json({ partnerBank: safePartnerBank }, { status: 200 });

    } catch (error) {
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}