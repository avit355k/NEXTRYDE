import type { IUserData } from "@/types/user";

export type VehicleType =
| "bike"
| "scooter"
| "auto"
| "taxi"
| "sedan"
| "suv"
| "parcel";

export interface IVehicleOwner {
_id: string;
owner: IUserData;
type: VehicleType;
vehicleModel: string;
number: string;
imageUrl?: string;
baseFare?: number;
pricePerKM?: number;
waitingCharge?: number;
status: "approved" | "pending" | "rejected";
rejectionReason?: string;
isActive: boolean;
createdAt: string;
updatedAt: string;
}
