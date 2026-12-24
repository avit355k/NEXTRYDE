"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Clock, Lock, Video } from "lucide-react";
import RejectionCard from "./RejectionCard";
import StatusCard from "./StatusCard";
import ActionCard from "./ActionCard";
import axios from "axios";
import PricingModal from "./PricingModal";
import { IVehicle } from "@/models/vehicle.model";
import { Button } from "./ui/button";

type Step = {
    id: number;
    title: string;
    route?: string;
};

const STEPS: Step[] = [
    { id: 1, title: "Vehicle", route: "/partner/onboarding/vehicle" },
    { id: 2, title: "Documents", route: "/partner/onboarding/documents" },
    { id: 3, title: "Bank", route: "/partner/onboarding/bank" },
    { id: 4, title: "Review" },
    { id: 5, title: "Video KYC" },
    { id: 6, title: "Pricing" },
    { id: 7, title: "Final Review" },
    { id: 8, title: "Live" },
];

const TOTAL_STEPS = STEPS.length;

export default function PartnerDashboard() {
    const router = useRouter();
    const [activeStep, setActiveStep] = useState(1);
    const { userData } = useSelector((state: RootState) => state.user);
    const [requestLoading, setRequestLoading] = useState(false);
    const [showPricing, setShowPricing] = useState(false);
    const [vehicleData, setVehicleData] = useState<IVehicle | null>(null);


    useEffect(() => {
        if (userData) {
            setActiveStep((userData.partnerOnBoardingSteps ?? 1) + 1);
        }
    }, [userData]);

    const gotoStep = (step: Step) => {
        if (step.id === 6 && userData?.partnerStatus === "approved" && userData.videoKycStatus === "approved") {
            setShowPricing(true);
            return
        }
        if (step.route && step.id <= activeStep) {
            router.push(step.route);
        }
    }

    // Ensure progress clamps between 0% and 100%
    const currentStepClamped = Math.min(Math.max(activeStep, 1), TOTAL_STEPS);
    const progressPercentage = ((currentStepClamped - 1) / (TOTAL_STEPS - 1)) * 100;

    useEffect(() => {
        const fetchVehicle = async () => {
            try {
                const { data } = await axios.get(
                    "/api/partner/onboarding/pricing"
                );

                setVehicleData(data.vehicle);
            } catch (error: any) {
                if (error?.response?.status === 404) {
                    console.log("No vehicle registered yet.");
                    setVehicleData(null);
                    return;
                }

                console.error(
                    "Fetch Vehicle Error:",
                    error?.response?.data?.message || error.message
                );
            }
        };

        if (userData) {
            fetchVehicle();
        }
    }, [userData]);

    return (
        <div className="min-h-screen bg-linear-to-br from-gray-100 to-gray-200 py-12 px-6 sm:px-12 lg:px-20 pt-25">
            <div className="max-w-7xl mx-auto space-y-10">
                <div>
                    <h1 className="text-4xl font-bold text-gray-900">Partner Onboarding</h1>
                    <p className="text-gray-600 mt-2">Complete all steps to activate your account</p>
                </div>

                <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-xl border overflow-x-auto">
                    <div className="relative min-w-175 pt-2 pb-6">
                        {/* Track: starts at center of step 1, ends at center of last step */}
                        <div className="absolute top-6 left-[6.25%] right-[6.25%] h-1 bg-gray-200 rounded-full overflow-hidden">
                            {/* Progress fill (percentage is relative to the track, so 100% stops exactly at the last node) */}
                            <motion.div
                                initial={{ width: "0%" }}
                                animate={{ width: `${progressPercentage}%` }}
                                transition={{ duration: 0.6, ease: "easeInOut" }}
                                className="h-full bg-black rounded-full"
                            />
                        </div>

                        {/* Step Nodes: equal-width columns */}
                        <div className="relative flex items-center justify-center z-10">
                            {STEPS.map((step) => {
                                const isCompleted = step.id < activeStep;
                                const isCurrent = step.id === activeStep;
                                const isLocked = step.id > activeStep;
                                const isClickable = step.id <= activeStep;

                                return (
                                    <div
                                        key={step.id}
                                        className={`flex-1 flex flex-col items-center ${isClickable ? "cursor-pointer" : "cursor-not-allowed"}`}
                                        onClick={() => gotoStep(step)}
                                    >
                                        <div
                                            className={`w-9 h-9 rounded-full flex items-center justify-center font-medium text-sm transition-colors duration-300
                                                  ${isCompleted ? "bg-black text-white"
                                                    : isCurrent ? "bg-gray-600 text-white ring-4 ring-gray-300"
                                                        : "bg-gray-100 text-gray-400 border border-gray-300"
                                                }`}
                                        >
                                            {isLocked ? <Lock size={15} strokeWidth={2} /> : step.id}
                                        </div>
                                        <span
                                            className={`mt-3 text-xs font-medium whitespace-nowrap ${isCurrent || isCompleted ? "text-black" : "text-gray-400"}`}
                                        >
                                            {step.title}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {
                    activeStep === 4 && userData?.partnerStatus === 'rejected' && (

                        <RejectionCard
                            title="Action Rejected"
                            reason={userData?.rejectionReason}
                            actionLabel={`Review And Update`}
                            onAction={() => {
                                router.push("/partner/onboarding/vehicle")
                            }}
                        />
                    )
                }
                {
                    activeStep === 4 && userData?.partnerStatus === "pending" && (
                        <StatusCard
                            icon={<Clock size={18} />}
                            title={"Document Under Review"}
                            desc={"Admin is verifying your documents"} />
                    )
                }
                {activeStep === 6 && userData?.videoKycStatus === "approved" ?
                    (
                        <StatusCard
                            icon={<Check size={18} />}
                            title={"Video Kyc Is Completed"}
                            desc={"You can now proceed to pricing"} />
                    ) : activeStep === 5 && (
                        userData?.videoKycStatus === "rejected" ? (
                            <RejectionCard
                                title="Video Kyc Rejected"
                                reason={userData?.videoKycRejectionReason}
                                actionLabel={requestLoading ? "Requesting" : "Request Again"}
                                onAction={async () => {
                                    setRequestLoading(true);
                                    await axios.post("/api/partner/video-kyc/request");
                                    setRequestLoading(false);
                                }}
                            />
                        ) : userData?.videoKycStatus === "in_progress" && userData.videoKycStatus ? (
                            <ActionCard
                                icon={<Video size={18} />}
                                title={"Admin Startted Video Kyc"}
                                button={"Join call"}
                                onClick={() => router.push(`/video-kyc/${userData.videoKycRoomId}`)}
                            />
                        ) : (
                            <StatusCard
                                icon={<Clock size={18} />}
                                title={"Wating For Admin"}
                                desc={"Admin will initiate video kyc shortly"} />
                        )
                    )}

                {
                    activeStep === 7 && vehicleData?.status === "pending" && (
                        <StatusCard
                            icon={<Clock size={18} />}
                            title={"Pricing Under Review"}
                            desc={"Admin is reviewing your pricing"}
                        />
                    )
                }

                {
                    activeStep === 7 && vehicleData?.status === "rejected" && (
                        <RejectionCard
                            title="Pricing rejected"
                            reason={vehicleData.rejectionReason}
                            actionLabel="Edit & Resubmit"
                            onAction={() => setShowPricing(true)}
                        />
                    )
                }

                {
                    activeStep === 8 && vehicleData?.status === "approved" && (
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            className=" bg-white text-black p-10 shadow-2xl rounded-xl">
                            <h2 className="font-semibold text-xl ">You Are Live 🎉</h2>

                            <Button className="mt-6 gap-2 items-center">
                                Go to Booking  <ArrowRight size={15} />
                            </Button>
                        </motion.div>
                    )
                }


            </div>

            <PricingModal
                open={showPricing}
                onClose={() => setShowPricing(false)}
                data={vehicleData}
            />
        </div>
    );
}