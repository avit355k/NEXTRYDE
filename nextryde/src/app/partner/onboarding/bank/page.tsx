"use client";

import { motion } from "motion/react";

import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, CheckCircle, CircleDashed, CreditCard, Landmark, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import axios from "axios";
import { PartnerBank } from './../../../../models/partnerBank.model';

const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_NUMBER_REGEX = /^\d{9,18}$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;

export default function Page() {
    const router = useRouter();

    const [accountHolderName, setAccountHolderName] = useState("");
    const [bankAccountNumber, setBankAccountNumber] = useState("");
    const [ifscCode, setIfscCode] = useState("");
    const [mobileNumber, setMobileNumber] = useState("");
    const [upiId, setUpiId] = useState("");

    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState("");

    const sanitizedIfsc = ifscCode.trim().toUpperCase();

    const isNameValid = accountHolderName.trim().length >= 3;
    const isAccountNumberValid = ACCOUNT_NUMBER_REGEX.test(bankAccountNumber.trim());
    const isIfscValid = IFSC_REGEX.test(sanitizedIfsc);
    const isMobileValid = MOBILE_REGEX.test(mobileNumber.replace(/\D/g, ""));

    // const canSubmit = isNameValid && isAccountNumberValid && isIfscValid && isMobileValid;

    // bank details form submission handler
    const handleBank = async () => {
        setErr("");
        // Basic validation
        if (!accountHolderName.trim()) {
            setErr("Please enter the account holder name.");
            return;
        }

        if (!bankAccountNumber.trim()) {
            setErr("Please enter the bank account number.");
            return;
        }

        if (!ifscCode.trim()) {
            setErr("Please enter the IFSC code.");
            return;
        }

        if (!mobileNumber.trim()) {
            setErr("Please enter the mobile number.");
            return;
        }
        setLoading(true);
        try {
            const { data } = await axios.post("/api/partner/onboarding/bank", {
                accountHolderName: accountHolderName.trim().toUpperCase(),
                bankAccountNumber: bankAccountNumber.trim(),
                ifscCode: sanitizedIfsc,
                mobileNumber: mobileNumber.trim(),
                upiId: upiId.trim() || undefined,
            });
            console.log("Bank details submitted:", data);
            router.push("/");
        } catch (error: any) {
            console.error("Error in handleBank:", error);
            setErr(error.response?.data?.message || "An error occurred while submitting bank details.");
        } finally {
            setLoading(false);
        }
    }
    //get bank details
    useEffect(() => {
        const getBankdetails = async () => {
            try {
                const { data } = await axios.get('/api/partner/onboarding/bank');
                if (data?.partnerBank) {
                    const bank = data.partnerBank;
                    setAccountHolderName(bank.accountholder ?? "");
                    setBankAccountNumber(bank.accountNumber ?? "");
                    setIfscCode(bank.ifsc ?? "");
                    setMobileNumber(bank.mobileNumber ?? "");
                    setUpiId(bank.upi ?? "");
                }
            } catch (error) {
                console.error('Failed to fetch Bank Details:', error)
            }
        }
        getBankdetails();
    }, [])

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
                        Step 3 of 3
                    </p>

                    <h1 className="text-2xl font-bold mt-1">
                        Bank & Payout Setup
                    </h1>
                    <p className="text-sm text-gray-500 mt-2">
                        used for partner payouts and refunds.
                    </p>
                </div>

                <div className="mt-8 space-y-6">
                    {/* Bank Holder Name */}
                    <div>
                        <label htmlFor="ahn" className="text-xs font-semibold text-gray-500">Account Holder Name</label>
                        <div className="flex items-center gap-2 mt-2">
                            <div className="text-gray-400"><BadgeCheck size={18} /></div>
                            <input
                                type="text"
                                id="ahn"
                                placeholder="as per bank records"
                                value={accountHolderName}
                                onChange={(e) => setAccountHolderName(e.target.value)}
                                className={`mt-2 w-full border-b  pb-2 text-sm focus:outline-none
                                  ${isNameValid ? "border-gray-300 focus:border-black transition" :
                                        "border-red-600 focus:border-red-500 transition"}  `}
                            />
                        </div>
                        {!isNameValid && <p className="mt-1 text-xs text-red-500">minimum 3 character required</p>}
                    </div>
                    {/* Bank Account Number */}
                    <div>
                        <label htmlFor="ban" className="text-xs font-semibold text-gray-500">Bank Account Number</label>
                        <div className="flex items-center gap-2 mt-2">
                            <div className="text-gray-400"><CreditCard size={18} /></div>
                            <input
                                type="text"
                                id="ban"
                                placeholder="Enter Account Number"
                                value={bankAccountNumber}
                                onChange={(e) => setBankAccountNumber(e.target.value)}
                                className={`mt-2 w-full border-b  pb-2 text-sm focus:outline-none
                                  ${isAccountNumberValid ? "border-gray-300 focus:border-black transition" :
                                        "border-red-600 focus:border-red-500 transition"}  `}
                            />
                        </div>
                        {!isAccountNumberValid && <p className="mt-1 text-xs text-red-500">minimum 9 digit required</p>}
                    </div>
                    {/* Ifsc code */}
                    <div>
                        <label htmlFor="ifsc" className="text-xs font-semibold text-gray-500">IFSC Code</label>
                        <div className="flex items-center gap-2 mt-2">
                            <div className="text-gray-400"><Landmark size={18} /></div>
                            <input
                                type="text"
                                id="ifsc"
                                placeholder="HDFC0001234"
                                value={ifscCode}
                                onChange={(e) => setIfscCode(e.target.value)}
                                className={`mt-2 w-full border-b  pb-2 text-sm focus:outline-none
                                  ${isIfscValid ? "border-gray-300 focus:border-black transition" :
                                        "border-red-600 focus:border-red-500 transition"}  `}
                            />
                        </div>
                        {!isIfscValid && <p className="mt-1 text-xs text-red-500">ifsc code is not valid </p>}
                    </div>
                    {/* mobile number */}
                    <div>
                        <label htmlFor="mobile" className="text-xs font-semibold text-gray-500">Mobile Number</label>
                        <div className="flex items-center gap-2 mt-2">
                            <div className="text-gray-400"><Phone size={18} /></div>
                            <input
                                type="text"
                                id="mobile"
                                placeholder="+91 9876543210"
                                value={mobileNumber}
                                onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                                className={`mt-2 w-full border-b  pb-2 text-sm focus:outline-none
                                  ${isMobileValid ? "border-gray-300 focus:border-black transition" :
                                        "border-red-600 focus:border-red-500 transition"}  `}
                            />
                        </div>
                        {!isMobileValid && <p className="mt-1 text-xs text-red-500">please enter 10 digit mobile number</p>}
                    </div>
                    {/* Upi id */}
                    <div>
                        <label htmlFor="upi" className="text-xs font-semibold text-gray-500">UPI ID (Optional)</label>
                        <div className="flex items-center gap-2 mt-2">
                            <input
                                type="text"
                                id="upi"
                                placeholder="user@upi"
                                value={upiId}
                                onChange={(e) => setUpiId(e.target.value)}
                                className="mt-2 w-full border-b border-gray-300 pb-2 text-sm 
                            focus:outline-none focus:border-black transition"
                            />
                        </div>
                    </div>
                </div>

                <div className="mt-6 flex items-center gap-3 text-xs text-gray-500">
                    <CheckCircle size={16} className="mt-0.5" />
                    <p>Bank details are securely stored and verified.This usually takes 2-3 business days.</p>
                </div>
                {err &&
                    <p className="text-red-500 mt-1 text-sm">*{err}</p>
                }
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="mt-8 w-full h-14 rounded-2xl bg-black text-white font-semibold
                    flex items-center justify-center gap-2 disabled:opacity-40 transition"
                    onClick={handleBank} disabled={loading}
                >
                    {!loading ? "Continue" : <CircleDashed size={20} color="white" className="animate-spin" />}
                </motion.button>

            </motion.div>
        </div>
    );
}