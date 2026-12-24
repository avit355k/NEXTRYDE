"use client"

import { AnimatePresence, motion } from 'motion/react';

import AnimatedCard from "@/components/AnimatedCard";
import DocPreview from "@/components/DocPreview";

import { IPartnerBank } from "@/models/partnerBank.model";
import { IPartnerDocs } from "@/models/partnerDocs.model";
import { IUser } from "@/models/user.model";
import { IVehicle } from "@/models/vehicle.model";

import { Button } from "@/components/ui/button";
import { BankIcon } from "@phosphor-icons/react";

import axios from "axios";
import { ArrowLeft, CheckCircle, Clock, XCircle, Car, File, ShieldCheck } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function Page() {
    const { id } = useParams();
    const router = useRouter();

    const [data, setData] = useState<IUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [vehicleDetails, setVehicleDetails] = useState<IVehicle | null>(null);
    const [partnerDocs, setPartnerDocs] = useState<IPartnerDocs | null>(null);
    const [bankDetails, setBankDetails] = useState<IPartnerBank | null>(null);

    const [showApprove, setShowApprove] = useState(false);
    const [showReject, setShowReject] = useState(false);
    const [rejectReason, setRejectReason] = useState('');

    const getPartnerReviews = async () => {
        try {
            setLoading(true);
            const { data } = await axios.get(`/api/admin/reviews/partner/${id}`);

            console.log(data);
            setData(data.partner);
            setVehicleDetails(data.Vehicle);
            setPartnerDocs(data.Documents);
            setBankDetails(data.Bank);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (id) {
            getPartnerReviews();
        }
    }, [id]);

    //approve partner
    const handleApprove = async () => {
        try {
            const { data } = await axios.patch(`/api/admin/reviews/partner/${id}/approve`);

            console.log(data);
            router.push("/");
            setShowApprove(false);
        } catch (error) {
            console.error(error)
        }
    };


    //reject partner
    const handleReject = async () => {
        try {
            const { data } = await axios.patch(`/api/admin/reviews/partner/${id}/reject`);

            console.log(data);

            setShowReject(false);
            setRejectReason('');
            router.push("/");
        } catch (error) {
            console.error(error)
        }
    };


    if (loading) {
        return (
            <div className="min-h-screen grid place-items-center text-gray-500">
                Loading Partner.....
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-linear-to-br from-gray-100 to-gray-200 ">
            <div className="sticky top-0 z-40 backdrop-blur-xl bg-white/70 border-b">
                <div className="w-full mx-auto px-6 h-16 flex items-center gap-4">
                    <Button
                        variant="outline"
                        className="w-10 h-10 rounded-full  mr-4 flex items-center justify-center shrink-0"
                        onClick={() => router.back()}
                    >
                        <ArrowLeft size={18} />
                    </Button>

                    <div className="flex-1">
                        <div className="font-semibold text-lg">
                            {data?.name}
                        </div>

                        <div className="text-xs text-gray-500 ">
                            {data?.email}
                        </div>
                    </div>

                    {data?.partnerStatus === "approved" ? (
                        <div className="px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2
                             bg-green-100 text-green-700">
                            <CheckCircle size={14} />
                            Approved
                        </div>
                    ) : data?.partnerStatus === "rejected" ? (
                        <div className="px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2
                             bg-red-100 text-red-700">
                            <XCircle size={14} />
                            Rejected
                        </div>
                    ) : (
                        <div className="px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2
                             bg-yellow-100 text-yellow-700">
                            <Clock size={14} />
                            Pending
                        </div>
                    )
                    }
                </div>

            </div>

            <main className="max-w-7xl mx-auto px-6 py-6 grid lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2 space-y-8">
                    <AnimatedCard title="Vehicle Details" icon={<Car size={18} />}>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Vehicle Type</span>
                            <span className="font-semibold text-black">{vehicleDetails?.type || "_"}</span>
                        </div>

                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Vehicle Number</span>
                            <span className="font-semibold text-black">{vehicleDetails?.number || "_"}</span>
                        </div>

                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Vehicle Model</span>
                            <span className="font-semibold text-black">{vehicleDetails?.vehicleModel || "_"}</span>
                        </div>
                    </AnimatedCard>

                    <AnimatedCard title="Documents" icon={<File size={18} />}>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                            <DocPreview label={"Aadhar Card"} url={partnerDocs?.aadharUrl} />
                            <DocPreview label={"Driving License"} url={partnerDocs?.licenseUrl} />
                            <DocPreview label={"Registration Certificate"} url={partnerDocs?.rcUrl} />
                        </div>
                    </AnimatedCard>

                </div>

                <div className="space-y-8">

                    <AnimatedCard title="Bank Details" icon={<BankIcon size={18} />}>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Account Holder Name</span>
                            <span className="font-semibold text-black">{bankDetails?.accountholder || "_"}</span>
                        </div>

                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Account Number</span>
                            <span className="font-semibold text-black">{bankDetails?.accountNumber || "_"}</span>
                        </div>

                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">IFSC Code</span>
                            <span className="font-semibold text-black">{bankDetails?.ifsc || "_"}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">UPI ID</span>
                            <span className="font-semibold text-black">{bankDetails?.upi || "_"}</span>
                        </div>
                    </AnimatedCard>

                    {data?.partnerStatus === "pending" && (
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            whileHover={{ y: -4 }}
                            className="bg-white rounded-4xl p-8 shadow-xl space-y-6"
                        >
                            <div className='flex items-center gap-2 font-semibold'>
                                <ShieldCheck size={18} />Admin Check
                            </div>

                            <p className='text-gray-500 text-sm '>
                                Verify Documents Carefully Before Approving
                            </p>
                            <div className='flex flex-col gap-4'>

                                <Button onClick={() => setShowApprove(true)}>Approve</Button>
                                <Button variant="destructive" onClick={() => setShowReject(true)}>
                                    Reject
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </main>
            {/* Approve Modal */}
            {
                <AnimatePresence>
                    {showApprove && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className='fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center
                             justify-center px-4'
                        >
                            <motion.div
                                initial={{ scale: 0.9 }}
                                animate={{ scale: 1 }}
                                className='bg-white rounded-3xl p-6 w-full max-w-sm'>
                                <h2 className='text-lg font-bold'>Approve Partner ?</h2>
                                <p className='text-sm text-gray-500 mt-2'>confirm all information has been verified</p>

                                <div className='flex gap-2 mt-6'>
                                    <Button variant="outline" className="flex-1" onClick={() => setShowApprove(false)}>
                                        Cancel
                                    </Button>
                                    <Button className="flex-1 bg-black text-white" onClick={handleApprove}>
                                        Approve
                                    </Button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            }

            {/* Reject Modal */}
            {
                <AnimatePresence>
                    {showReject && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className='fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center
                             justify-center px-4'
                        >
                            <motion.div
                                initial={{ scale: 0.9 }}
                                animate={{ scale: 1 }}
                                className='bg-white rounded-3xl p-6 w-full max-w-sm'>
                                <h2 className='text-lg font-bold'>Reject Partner?</h2>
                                <p className='text-sm text-gray-500 mt-2'>Please provide a reason for rejecting this partner</p>

                                <textarea
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                    placeholder='Enter reason for rejection...'
                                    rows={4}
                                    className='w-full mt-4 p-3 border border-gray-200 rounded-xl text-sm resize-none
                                          focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-400'
                                />

                                <div className='flex gap-2 mt-6'>
                                    <Button variant="outline" className="flex-1" onClick={() => setShowReject(false)}>
                                        Cancel
                                    </Button>
                                    <Button variant="destructive" className="flex-1"
                                        onClick={handleReject}>
                                        Reject
                                    </Button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            }

        </div>
    );
}