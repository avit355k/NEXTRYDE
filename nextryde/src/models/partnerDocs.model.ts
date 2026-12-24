import mongoose from "mongoose";

export interface IPartnerDocs {
    owner: mongoose.Types.ObjectId,
    aadharUrl: string,
    licenseUrl: string,
    rcUrl: string,
    status: "approved" | "pending" | "rejected",
    isActive: boolean,
    createdAt: Date,
    updatedAt: Date
}

const partnerDocsSchema = new mongoose.Schema<IPartnerDocs>({
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },
    aadharUrl: {
        type: String,
        required: true
    },
    rcUrl: {
        type: String,
        required: true
    },
    licenseUrl: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ["approved", "pending", "rejected"],
        default: "pending"
    },
    isActive: {
        type: Boolean,
        default: false
    }

}, { timestamps: true });

export const PartnerDocs = mongoose.models.PartnerDocs || mongoose.model<IPartnerDocs>("PartnerDocs", partnerDocsSchema);