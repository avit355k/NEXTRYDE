"use client"
import { useState } from "react";

import { CircleDashed, Lock, Mail, User, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "./ui/button";
import Image from "next/image";
import axios from "axios";
import { getSession, signIn } from "next-auth/react";
import { OTPInput, SlotProps } from "input-otp";


type protoType = {
    open: boolean,
    onClose: () => void
}

type stepType = "login" | "signup" | "otp";

export default function AuthModal({ open, onClose }: protoType) {
    const [step, setStep] = useState<stepType>("login");

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [otp, setOtp] = useState("");

    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState("");


    //sign up Function
    const handleSignUp = async () => {
        setErr("");
        setLoading(true);

        try {
            await axios.post("/api/auth/register", {
                name,
                email,
                password,
            });

            setStep("otp");
        } catch (error: any) {
            setErr(
                error.response?.data?.message ?? "Something went wrong"
            );
        } finally {
            setLoading(false);
        }
    };

    //verify email function
    const handleVerifyEmail = async () => {
        setErr("");

        if (otp.length !== 6) {
            setErr("Please enter the 6-digit OTP");
            return;
        }

        setLoading(true);

        try {
            await axios.post("/api/auth/verify-email", {
                email,
                otp,
            });

            setOtp("");
            setPassword("");
            setErr("");
            setStep("login");
        } catch (error: any) {
            setErr(
                error.response?.data?.message ?? "Something went wrong"
            );
        } finally {
            setLoading(false);
        }
    };

    //signin function
    const handleSignin = async () => {
        setErr("");
        setLoading(true);
        try {
            const res = await signIn("credentials", {
                email, password, redirect: false
            });

            if (res?.error) {
                setErr(res.error);
                return;
            }

            if (res?.ok) {
                const session = await getSession();

                console.log("Login successful");
                console.log("Session:", session);

                onClose();
            }
        } catch (error: any) {
            console.error(error);
            setErr(
                error.response?.data?.message ?? "Something went wrong"
            );
        } finally {
            setLoading(false);
        }
    };

    //google login
    const handleGoogleSignin = async () => {
        await signIn("google");
    };

    // //otp change
    // const handleChangeOtp = (index: number, value: string) => {
    //     if (!/^[0-9]?$/.test(value)) return;

    //     const updated = [...otp];
    //     updated[index] = value;
    //     setOtp(updated);

    //     if (!value && index > 0) {
    //         document.getElementById(`otp-${index + 1}`)?.focus()
    //     }
    // }

    // Custom Slot Component to match original CSS styling exactly
    const OTPSlot = (props: SlotProps) => (
        <div
            className={`w-10 h-12 sm:w-12 text-center text-lg font-semibold rounded-xl bg-white border outline-none flex items-center justify-center transition-all ${props.isActive
                ? "border-black ring-1 ring-black"
                : "border-black/20"
                }`}
        >
            {props.char}
            {props.hasFakeCaret && (
                <div className="w-px h-5 bg-black animate-pulse" />
            )}
        </div>
    );

    return (
        <AnimatePresence>
            {open && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        // onClick={onClose}
                        className="fixed inset-0 z-90 bg-black/90 backdrop-blur-md overflow-y-auto"
                    >
                        <div className="min-h-full flex items-center justify-center px-4 py-8">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 40 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                transition={{ duration: 0.35, ease: "easeOut" }}
                                exit={{ opacity: 0, scale: 0.95, y: 40 }}
                                className="w-full max-w-md"
                            >

                                <div className="relative max-h-[95vh] overflow-y-auto  no-scrollbar rounded-3xl bg-white border-black/10 sm:p-8 text-black ">
                                    {/* close button */}
                                    <div className="absolute right-4 top-4 text-gray-500 hover:text-black transition cursor-pointer"
                                        onClick={onClose}>
                                        <X size={22} />
                                    </div>
                                    {/* header */}
                                    <div className="mb-6 text-center">
                                        <h1 className="text-3xl font-extrabold tracking-widest">NextRyde</h1>
                                        <p className="mt-1 text-xs text-gray-500">Smart Vehicle Booking system</p>
                                    </div>

                                    {step !== "otp" && (
                                        <>
                                            <Button variant="outline" className="w-full h-11 text-sm font-semibold"
                                                onClick={handleGoogleSignin}
                                            >
                                                <Image src={"/Google.svg"} alt="Google Logo" width={20} height={20} />
                                                Continue With Google
                                            </Button>

                                            <div className="flex items-center gap-4 my-6">
                                                <div className=" flex-1 h-px bg-black/10" />
                                                <div className="text-xs text-gray-500">Or</div>
                                                <div className="flex-1 h-px bg-black/10" />
                                            </div>
                                        </>
                                    )}

                                    {/* login/signup content */}
                                    {step == "login" && (
                                        <motion.div
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                        >
                                            <h1 className="text-xl font-semibold text-center">Welcome Back</h1>


                                            <div className="mt-5 space-y-4">
                                                {/* Email */}
                                                <div className="flex items-center gap-3 border border-black/10 rounded-xl px-4 py-3">
                                                    <Mail size={18} className="text-gray-500" />

                                                    <input type="email" placeholder="Email" className="w-full bg-transparent outline-none text-sm"
                                                        onChange={(e) => setEmail(e.target.value)} value={email}
                                                    />
                                                </div>
                                                {/* password */}
                                                <div className="flex items-center gap-3 border border-black/10 rounded-xl px-4 py-3">
                                                    <Lock size={18} className="text-gray-500" />

                                                    <input type="password" placeholder="Password" className="w-full bg-transparent outline-none text-sm"
                                                        onChange={(e) => setPassword(e.target.value)} value={password}
                                                    />
                                                </div>

                                                {err && (
                                                    <p className="text-sm text-center text-red-500">
                                                        {err}
                                                    </p>
                                                )}

                                                <Button variant="default" className="w-full h-11 font-semibold rounded-full"
                                                    disabled={loading} onClick={handleSignin}
                                                >
                                                    {!loading ? "Login" :
                                                        <CircleDashed size={18} color="white" className="animate-spin" />
                                                    }
                                                </Button>
                                            </div>

                                            <p className="mt-6 text-center text-sm text-gray-500">
                                                Don't have an account? <br />

                                                <span onClick={() => { setStep("signup") }}
                                                    className="text-black font-medium hover:underline cursor-pointer">
                                                    Sign Up
                                                </span>
                                            </p>
                                        </motion.div>
                                    )}

                                    {step == "signup" && (
                                        <motion.div
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                        >
                                            <h1 className="text-xl font-semibold text-center">Create Account</h1>


                                            <div className="mt-4 space-y-4">
                                                {/* full name */}
                                                <div className="flex items-center gap-3 border border-black/10 rounded-xl px-4 py-3">
                                                    <User size={18} className="text-gray-500" />
                                                    <input type="text" placeholder="Fullname" className="w-full bg-transparent outline-none text-sm"
                                                        onChange={(e) => setName(e.target.value)} value={name}
                                                    />
                                                </div>

                                                {/* Email */}
                                                <div className="flex items-center gap-3 border border-black/10 rounded-xl px-4 py-3">
                                                    <Mail size={18} className="text-gray-500" />
                                                    <input type="email" placeholder="Email" className="w-full bg-transparent outline-none text-sm"
                                                        onChange={(e) => setEmail(e.target.value)} value={email}
                                                    />
                                                </div>
                                                {/* password */}
                                                <div className="flex items-center gap-3 border border-black/10 rounded-xl px-4 py-3">
                                                    <Lock size={18} className="text-gray-500" />
                                                    <input type="password" placeholder="Password" className="w-full bg-transparent outline-none text-sm"
                                                        onChange={(e) => setPassword(e.target.value)} value={password}
                                                    />
                                                </div>

                                                {err && <p className="text-red-500">{err} </p>}

                                                <Button variant="default" className="w-full h-11 font-semibold rounded-full"
                                                    disabled={loading} onClick={handleSignUp}
                                                >
                                                    {!loading ? "sign up" :
                                                        <CircleDashed size={18} color="white" className="animate-spin" />
                                                    }
                                                </Button>
                                            </div>

                                            <p className="mt-6 text-center text-sm text-gray-500">
                                                Already have an account? <br />

                                                <span onClick={() => { setStep("login") }}
                                                    className="text-black font-medium hover:underline cursor-pointer">
                                                    Sign In
                                                </span>
                                            </p>
                                        </motion.div>
                                    )}

                                    {step == "otp" && (
                                        <motion.div
                                            key="otp"
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -20 }}

                                        >
                                            <h2 className="text-xl font-semibold">Verify Otp</h2>

                                            <p className="mt-2  text-sm text-gray-500">
                                                Enter the 6-digit OTP sent to your email
                                            </p>


                                            <div className="mt-6 flex justify-between gap-2">
                                                {/* {otp.map((digit, i) => (
                                                    <input
                                                        key={i}
                                                        id={`otp-${i}`}
                                                        value={digit}
                                                        maxLength={1}
                                                        className="w-10 h-12 sm:w-12 text-center text-lg font-semibold rounded-xl
                                                        bg-white border border-black/20 outline-none
                                                        "
                                                        onChange={(e) => handleChangeOtp(i, e.target.value)}
                                                    />
                                                ))} */}
                                                <OTPInput
                                                    maxLength={6}
                                                    value={otp}
                                                    onChange={setOtp}
                                                    containerClassName="flex gap-2 justify-between w-full"
                                                    render={({ slots }) => (
                                                        <>
                                                            {slots.map(
                                                                (slot, idx) => (
                                                                    <OTPSlot
                                                                        key={idx}
                                                                        {...slot}
                                                                    />
                                                                )
                                                            )}
                                                        </>
                                                    )}
                                                />


                                            </div>
                                            {err && (
                                                <p className="mt-3 text-sm text-center text-red-500">
                                                    {err}
                                                </p>
                                            )}
                                            <Button variant="default" className="w-full h-11 font-semibold rounded-full mt-6"
                                                disabled={loading} onClick={handleVerifyEmail}
                                            >
                                                {!loading ? (
                                                    "Verify And Create Account"
                                                ) : (
                                                    <CircleDashed
                                                        size={18}
                                                        className="animate-spin text-white"
                                                    />
                                                )}
                                            </Button>

                                        </motion.div>
                                    )}
                                </div>

                            </motion.div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};