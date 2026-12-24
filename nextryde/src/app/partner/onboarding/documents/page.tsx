"use client";

import { motion } from "motion/react";
import { useState } from "react";
import axios from "axios";

import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { ArrowLeft, CircleDashed, FileCheck, UploadCloud } from "lucide-react";

type docType = "aadhar" | "license" | "rc";

export default function Page() {
    const router = useRouter();
    const [docs, setDocs] = useState<Record<docType, File | null>>({
        aadhar: null,
        license: null,
        rc: null,
    });

    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState("");

    // Function to handle file selection
    const handleFileChange = (doc: docType, file: File | null) => {
        if (!file) return;
        setDocs((prev) => ({ ...prev, [doc]: file }));
    }

    // Function to handle form submission
    const handleSubmit = async () => {
        setErr("");
        setLoading(true);
        try {
            const formData = new FormData();

            if (!docs.aadhar || !docs.license || !docs.rc) {
                setErr("Please upload all required documents.");
                setLoading(false);
                return;
            }

            formData.append("aadhar", docs.aadhar);
            formData.append("license", docs.license);
            formData.append("rc", docs.rc);

            const res = await axios.post("/api/partner/onboarding/documents", formData);
            console.log("Upload successful:", res.data);

            setDocs({ aadhar: null, license: null, rc: null });
            setErr("");

           router.push("/partner/onboarding/bank");
        } catch (error: any) {
            console.error("Error message:", error?.message);
            setErr(error.response?.data?.message || "Failed to upload documents. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen bg-white flex items-center justify-center px-4">

            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="w-full max-w-xl bg-white rounded-3xl border border-gray-200 p-6 sm:p-8
                shadow-[0_25px_70px_rgba(0,0,0,0.15)]"
            >
                <div className="relative text-center">
                    <Button variant="ghost" className="absolute left-0 top-0 w-9 h-9 flex items-center justify-center rounded-full"
                        onClick={() => router.back()}>
                        <ArrowLeft size={18} />
                    </Button>

                    <p className="text-xs text-gray-500 font-medium">
                        step 2 of 3
                    </p>

                    <h1 className="text-2xl font-bold mt-1">
                        Upload your Vehicle Documents
                    </h1>
                    <p className="text-sm text-gray-500 mt-2">
                        Required for Verification
                    </p>
                </div>

                <div className="mt-8 space-y-6">
                    <motion.label
                        whileHover={{ scale: 1.02 }}
                        className="flex items-center justify-between p-4 rounded-2xl border border-gray-200
                        cursor-pointer hover:border-black transition"
                    >
                        <div>
                            <p className="text-sm font-semibold">Aadhaar/ ID Proof</p>
                            <p className="text-xs">Government issued ID</p>
                        </div>

                        <div className=" flex flex-col items-center justify-center gap-1">
                            <span className="text-xs text-gray-400 max-w-32 truncate">
                                {docs.aadhar ? docs.aadhar.name : "Upload"}
                            </span>
                            <div className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center">
                                <UploadCloud size={16} />
                            </div>
                        </div>

                        <input type="file" className="hidden" accept=".pdf,image/jpeg,image/png" onChange={(e) => handleFileChange("aadhar", e.target.files?.[0] || null)} />

                    </motion.label>

                    <motion.label
                        whileHover={{ scale: 1.02 }}
                        className="flex items-center justify-between p-4 rounded-2xl border border-gray-200
                        cursor-pointer hover:border-black transition">

                        <div>
                            <p className="text-sm font-semibold">Driving License</p>
                            <p className="text-xs">valid driving license</p>
                        </div>

                        <div className=" flex flex-col items-center justify-center gap-1">
                            <span className="text-xs text-gray-400 max-w-32 truncate">
                                {docs.license ? docs.license.name : "Upload"}
                            </span>
                            <div className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center">
                                <UploadCloud size={16} />
                            </div>
                        </div>
                        <input type="file" className="hidden" accept=".pdf,image/jpeg,image/png" onChange={(e) => handleFileChange("license", e.target.files?.[0] || null)} />
                    </motion.label>

                    <motion.label
                        whileHover={{ scale: 1.02 }}
                        className="flex items-center justify-between p-4 rounded-2xl border border-gray-200
                        cursor-pointer hover:border-black transition">

                        <div>
                            <p className="text-sm font-semibold">Vehicle RC</p>
                            <p className="text-xs">Registration certificate</p>
                        </div>

                        <div className=" flex flex-col items-center justify-center gap-1">
                            <span className="text-xs text-gray-400 max-w-32 truncate">
                                {docs.rc ? docs.rc.name : "Upload"}
                            </span>
                            <div className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center">
                                <UploadCloud size={16} />
                            </div>
                        </div>

                        <input type="file" className="hidden" accept=".pdf,image/jpeg,image/png" onChange={(e) => handleFileChange("rc", e.target.files?.[0] || null)} />
                    </motion.label>



                </div>

                <div className="mt-6 flex items-center gap-3 text-xs text-gray-500">
                    <FileCheck size={16} className="mt-0.5" />
                    <p>Documents are securely stored and manually verified</p>
                </div>

                {err &&
                    <p className="text-red-500 mt-1 text-sm">*{err}</p>
                }

                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="mt-8 w-full h-14 rounded-2xl bg-black text-white font-semibold
                    flex items-center justify-center gap-2 disabled:opacity-40 transition"
                    onClick={handleSubmit} disabled={loading}
                >
                    {!loading ? "Continue" : <CircleDashed size={20} color="white" className="animate-spin" />}
                </motion.button>
            </motion.div>
        </div>
    );
}