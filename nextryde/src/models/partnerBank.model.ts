import mongoose from "mongoose";

export interface IPartnerBank {
    owner: mongoose.Types.ObjectId,
    accountholder: string,
    accountNumber: string,
    ifsc: string,
    upi?: string,
    status: "added" | "not_added" | "verified",
    createdAt: Date,
    updatedAt: Date
}

const partnerBankSchema = new mongoose.Schema<IPartnerBank>({
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    accountholder: {
        type: String,
        required: true,
        trim: true,
    },
    accountNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    ifsc: {
        type: String,
        required: true,
        trim: true
    },
    upi: {
      type: String,
      trim: true,
    },
    status: {
        type: String,
        enum: ["added", "not_added", "verified"],
        default: "not_added"
    },

}, { timestamps: true });

export const PartnerBank = mongoose.models.PartnerBank || mongoose.model<IPartnerBank>("PartnerBank", partnerBankSchema);