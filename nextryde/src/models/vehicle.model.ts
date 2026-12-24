import mongoose from "mongoose";

export type vehicleType = "bike" | "scooter" | "auto" | "taxi" | "sedan" | "suv" | "parcel";


export interface IVehicle {
    _id: string,
    owner: mongoose.Types.ObjectId,
    type: vehicleType,
    vehicleModel: string,
    number: string,
    imageUrl?: string,
    baseFare?: number,
    pricePerKM?: number;
    waitingCharge?: number;
    status: "approved" | "pending" | "rejected",
    rejectionReason?: string;
    isActive: boolean,
    createdAt: Date,
    updatedAt: Date
}

const vehicleSchema = new mongoose.Schema<IVehicle>({
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    type: {
        type: String,
        enum: ["bike", "scooter", "auto", "taxi", "sedan", "suv", "parcel"],
        required: true
    },
    vehicleModel: {
        type: String,
        required: true
    },
    number: {
        type: String,
        required: true,
        unique: true
    },
    imageUrl: String,
    baseFare: Number,
    pricePerKM: Number,
    waitingCharge: Number,
    status: {
        type: String,
        enum: ["approved", "pending", "rejected"],
        default: "pending"
    },
    rejectionReason: String,
    isActive: {
        type: Boolean,
        default: false
    }

}, { timestamps: true });

export const Vehicle = mongoose.models.Vehicle || mongoose.model<IVehicle>("Vehicle", vehicleSchema);