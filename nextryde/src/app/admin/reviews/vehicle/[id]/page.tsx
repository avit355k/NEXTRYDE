"use client"

import { AnimatePresence, motion } from 'motion/react';

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import axios from "axios";
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle, Clock, ImageIcon, IndianRupee, ShieldCheck, XCircle } from 'lucide-react';

import { IUser } from '@/models/user.model';
import { VehicleType } from '@/types/vehicleOwner';
import AnimatedCard from "@/components/AnimatedCard";
import { Car } from 'lucide-react';


interface IVehicle {
    _id: string,
    owner: IUser,
    type: VehicleType,
    vehicleModel: string,
    number: string,
    imageUrl?: string,
    baseFare?: number,
    pricePerKM?: number;
    waitingCharge?: number;
    status: "approved" | "pending" | "rejected",
    rejectionReason?: string;
    isActive: boolean,
    createdAt: string,
    updatedAt: string
}

export default function Page() {
    const { id } = useParams();
    const router = useRouter();

    const [data, setData] = useState<IVehicle | null>(null);
    const [loading, setLoading] = useState(true);

    const [showApprove, setShowApprove] = useState(false);
    const [showReject, setShowReject] = useState(false);
    const [rejectReason, setRejectReason] = useState('');

    useEffect(() => {
        const getPendingVehicle = async () => {
            try {
                setLoading(true);
                const { data } = await axios.get(`/api/admin/reviews/vehicle/${id}`);
                setData(data.Vehicle ?? null);
            } catch (error: any) {
                console.error(error?.response?.data?.message ?? error);
            } finally {
                setLoading(false);
            }
        };
        getPendingVehicle();
    }, [id]);

    //approve partner
    const handleApprove = async () => {
        try {
            const { data } = await axios.patch(`/api/admin/reviews/vehicle/${id}/approve`);

            console.log(data);
            router.push("/");
            setShowApprove(false);
        } catch (error) {
            console.error(error)
        }
    };

    //reject partner
    const handleReject = async () => {
        if (!rejectReason.trim()) {
            console.error("Rejection reason is required");
            return;
        }
        try {
            const { data: responseData } = await axios.patch(`/api/admin/reviews/vehicle/${id}/reject`,
                { rejectionReason: rejectReason.trim(), }
            );

            console.log(responseData.message);

            setData((prev) =>
                prev
                    ? {
                        ...prev,
                        status: "rejected",
                        isActive: false,
                        rejectionReason: rejectReason.trim(),
                    }
                    : null
            );
            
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
                Loading Vehicles Data.....
            </div>
        )
    }

    if (!data) {
        return (
            <div className="min-h-screen grid place-items-center text-gray-500">
                Vehicle not found.
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-linear-to-br from-gray-100 to-gray-200">
            <div className="sticky top-0 z-40 backdrop-blur-xl bg-white/70 border-b">
                <div className="w-full mx-auto px-6 h-16 flex items-center gap-4">
                    <Button
                        variant="outline"
                        className="w-10 h-10 rounded-full mr-4 flex items-center justify-center shrink-0"
                        onClick={() => router.back()}
                    >
                        <ArrowLeft size={18} />
                    </Button>

                    <div className="flex-1">
                        <div className="font-semibold text-lg">
                            {data.owner?.name}
                        </div>

                        <div className="text-xs text-gray-500">
                            {data.owner?.email}
                        </div>
                    </div>

                    {data.status === "approved" ? (
                        <div className="px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 bg-green-100 text-green-700">
                            <CheckCircle size={14} />
                            Approved
                        </div>
                    ) : data.status === "rejected" ? (
                        <div className="px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 bg-red-100 text-red-700">
                            <XCircle size={14} />
                            Rejected
                        </div>
                    ) : (
                        <div className="px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 bg-yellow-100 text-yellow-700">
                            <Clock size={14} />
                            Pending
                        </div>
                    )}
                </div>
            </div>

            <main className="max-w-7xl mx-auto px-6 py-6 grid lg:grid-cols-2 gap-10">

                <motion.div
                    whileHover={{ y: -4 }}
                    className='bg-white rounded-4xl p-8 shadow-xl space-y-6'
                >
                    {data.imageUrl ? (
                        <img src={data.imageUrl} alt='vehicle' className='w-full object-cover' />
                    ) : (
                        <div className='w-full object-cover'>
                            <ImageIcon size={25} />
                        </div>
                    )}
                </motion.div>

                <div className="space-y-8">
                    <AnimatedCard title="Vehicle Details" icon={<Car size={18} />}>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Vehicle Type</span>
                            <span className="font-semibold text-black">{data.type || "_"}</span>
                        </div>

                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">VehicleModel</span>
                            <span className="font-semibold text-black">{data.vehicleModel || "_"}</span>
                        </div>

                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Vehicle Number</span>
                            <span className="font-semibold text-black">{data?.number || "_"}</span>
                        </div>



                    </AnimatedCard>

                    <AnimatedCard title="Vehicle Price Configaration" icon={<IndianRupee size={18} />}>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Base Fare</span>
                            <span className="font-semibold text-black flex items-center"><IndianRupee size={13} />{data.baseFare || "_"}</span>
                        </div>

                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Price Per KM</span>
                            <span className="font-semibold text-black flex items-center"><IndianRupee size={13} />{data.pricePerKM || "_"}</span>
                        </div>

                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Waiting Charges</span>
                            <span className="font-semibold text-black flex items-center"><IndianRupee size={13} />{data.waitingCharge || "_"}</span>
                        </div>
                    </AnimatedCard>
                </div>
            </main>

            <div className="max-w-7xl mx-auto px-6 py-6">
                {data.status === "pending" && (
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
                            Verify Details Carefully Before Approving
                        </p>
                        <div className='flex flex-row gap-4'>

                            <Button onClick={() => setShowApprove(true)}>Approve</Button>
                            <Button variant="destructive" onClick={() => setShowReject(true)}>
                                Reject
                            </Button>
                        </div>
                    </motion.div>
                )}
            </div>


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
                                <h2 className='text-lg font-bold'>Approve Vehicle ?</h2>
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
                                <h2 className='text-lg font-bold'>Reject Vehicle?</h2>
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