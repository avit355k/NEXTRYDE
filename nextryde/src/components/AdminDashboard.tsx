"use client";

import axios from "axios";
import { useEffect, useState } from "react";
import KPI from "./KPI";
import { CheckCircle2, Clock, Truck, Users, Video, XCircle } from "lucide-react";
import TabButton from "./TabButton";
import { AnimatePresence, motion } from "motion/react";
import ContentList from "./ContentList";

type Stats = {
    totalApprovedPartners: number
    totalPartners: number
    totalPendingPartners: number
    totalRejectedPartners: number
}

type Tab = "partner" | "kyc" | "vehicle";

export default function AdminDashboard() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [activeTab, setActiveTab] = useState<Tab>("partner");
    const [partnerReviews, setPartnerReviews] = useState<any>();
    const [pendingKyc, setPendingKyc] = useState<any>();
    const [vehicleReviews, setVehicleReviews] = useState<any>();

    useEffect(() => {
        const GetDashboardData = async () => {
            try {
                const { data } = await axios.get('/api/admin/dashboard');

                console.log(data);
                setStats(data.stats);
                setPartnerReviews(data.pendingPartnerReviews);
                setVehicleReviews(data.pendingVehicles);
            } catch (error) {
                console.error(error);
            }
        };
        GetDashboardData();
    }, []);

    const handlePendingVideoKyc = async () => {
        try {
            const { data } = await axios.get('/api/admin/video-kyc/pending');

            console.log(data);
            setPendingKyc(data);
        } catch (error) {
            console.error(error);
        }
    };

    useEffect(() => {
        handlePendingVideoKyc();
    }, []);

    return (
        <div className="min-h-screen bg-linear-to-br from-gray-100 to-gray-200 py-12 px-6 sm:px-12 lg:px-20 pt-25">

            <div className="max-w-7xl mx-auto px-6 py-12 space-y-16">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
                    <KPI label="Total Partner" value={stats?.totalApprovedPartners} icon={<Users />} variant={"totalPartners"} />
                    <KPI label="Approved Partner" value={stats?.totalPartners} icon={<CheckCircle2 />} variant={"approved"} />
                    <KPI label="Pending Partner" value={stats?.totalPendingPartners} icon={< Clock />} variant={"pending"} />
                    <KPI label="Rejected Partner" value={stats?.totalRejectedPartners} icon={<XCircle />} variant={"rejected"} />
                </div>

                <div className="bg-white rounded-2xl p-2 shadow-lg border border-gray-100 flex flex-wrap gap-2">
                    <TabButton
                        active={activeTab === "partner"}
                        count={partnerReviews?.length ?? 0}
                        icon={<Users size={15} />}
                        onClick={() => setActiveTab("partner")}
                    >
                        Partner Reviews
                    </TabButton >

                    <TabButton
                        active={activeTab === "kyc"}
                        count={pendingKyc?.length ?? 0}
                        icon={<Video size={15} />}
                        onClick={() => setActiveTab("kyc")}
                    >
                        Pending Video KYC
                    </TabButton>

                    <TabButton
                        active={activeTab === "vehicle"}
                        count={vehicleReviews?.length ?? 0}
                        icon={<Truck size={15} />}
                        onClick={() => setActiveTab("vehicle")}
                    >
                        Pending Vehicle Reviews
                    </TabButton>
                </div>

                <AnimatePresence mode='wait'>
                    <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                        className="space-y-3"
                    >
                        {activeTab === "partner" && <ContentList data={partnerReviews ?? []} type={"partner"} />}
                        {activeTab === "kyc" && <ContentList data={pendingKyc ?? []} type={"kyc"} />}
                        {activeTab === "vehicle" && <ContentList data={vehicleReviews ?? []} type={"vehicle"} />}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
}