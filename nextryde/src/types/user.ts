export interface IUserData {
  _id: string;
  name?: string | null;
  email?: string | null;
  role: string;
  isEmailVerified?: boolean;
  partnerOnBoardingSteps?: number;
  partnerStatus?: "pending" | "approved" | "rejected";
  rejectionReason?: string | null;
  mobileNumber?: string;
  videoKycStatus?: "not_required" | "pending" | "in_progress" | "approved" | "rejected";
  videoKycRoomId?: string;
  videoKycRejectionReason?: string
}