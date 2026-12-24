import { NextRequest, NextResponse } from "next/server";

import connectDb from "@/lib/db";
import { auth } from "@/auth";
import { User } from "@/models/user.model";
import { Vehicle } from "@/models/vehicle.model";
import { PartnerDocs } from "@/models/partnerDocs.model";
import uploadOnCloudinary from "@/lib/cloudinary";

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "application/pdf",
];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(request: NextRequest) {
    try {
        await connectDb();

        const session = await auth();

        if (!session?.user?.email) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const user = await User.findOne({
            email: session.user.email,
        });

        if (!user) {
            return NextResponse.json(
                { message: "User not found" },
                { status: 404 }
            );
        }

        // Make sure vehicle step is completed
        const vehicle = await Vehicle.findOne({
            owner: user._id,
        });

        if (!vehicle) {
            return NextResponse.json(
                {
                    message: "Please complete vehicle details first",
                },
                { status: 400 }
            );
        }

        const formData = await request.formData();

        const aadhar = formData.get("aadhar");
        const license = formData.get("license");
        const rc = formData.get("rc");

        // Runtime file validation
        if (
            !(aadhar instanceof File) ||
            !(license instanceof File) ||
            !(rc instanceof File)
        ) {
            return NextResponse.json(
                {
                    message: "Aadhaar, license and RC are required",
                },
                { status: 400 }
            );
        }

        const filesToValidate: { file: File; label: string }[] = [
            { file: aadhar, label: "Aadhar" },
            { file: license, label: "License" },
            { file: rc, label: "RC" },
        ];

        // Validate file type and size
        for (const { file, label } of filesToValidate) {
            if (!ALLOWED_TYPES.includes(file.type)) {
                return NextResponse.json(
                    { message: `${label} must be a JPG, PNG or PDF file` },
                    { status: 400 }
                );
            }
            if (file.size > MAX_FILE_SIZE) {
                return NextResponse.json(
                    { message: `${label} must be under 5MB` },
                    { status: 400 }
                );
            }
        }
        // Prevent re-upload spam once already approved
        const existingDocs = await PartnerDocs.findOne({ owner: user._id });
        if (existingDocs?.status === "approved") {
            return NextResponse.json(
                { message: "Documents already approved. Contact support to update them." },
                { status: 400 }
            );
        }

        const folder = `partner-docs/${user._id}`;

        let aadharUpload, licenseUpload, rcUpload;

        // Upload Aadhaar
        const aadharUrl = await uploadOnCloudinary(aadhar);

        try {
            [aadharUpload, licenseUpload, rcUpload] = await Promise.all([
                uploadOnCloudinary(aadhar, folder),
                uploadOnCloudinary(license, folder),
                uploadOnCloudinary(rc, folder),
            ]);
        } catch (uploadError) {
            console.error("Cloudinary upload failed:", uploadError);
            return NextResponse.json(
                { message: "Failed to upload documents. Please try again." },
                { status: 500 }
            );
        }

        const partnerDocs = await PartnerDocs.findOneAndUpdate(
            { owner: user._id },
            {
                owner: user._id,
                aadharUrl: aadharUpload.url,
                licenseUrl: licenseUpload.url,
                rcUrl: rcUpload.url,
                status: "pending",
                rejectionReason: undefined,
                isActive: false,
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        // Complete documents step
        if (user.partnerOnBoardingSteps < 2) {
            user.partnerOnBoardingSteps = 2;
            await user.save();
        }

        return NextResponse.json(
            {
                message: "Documents uploaded successfully",
                onboardingStep: user.partnerOnBoardingSteps,
                status: partnerDocs.status,
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("Partner documents API error:", error);

        return NextResponse.json(
            {
                message: "Error uploading documents",
            },
            { status: 500 }
        );
    }
}