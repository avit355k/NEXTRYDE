"use client";
import { useEffect, useState } from "react";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "./ui/button";

import AuthModal from "./AuthModal";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/redux/store";
import { Bike, Car, ChevronRight, LogOut, TableOfContents, Truck, X } from "lucide-react";
import { signOut } from "next-auth/react";
import { setUserData } from '@/redux/userSlice';
import axios from "axios";
import { getSocket } from "@/lib/socket";



//navbar Items
const navItems = ["Home", "Booking", "About Us", "Services", "Contact"];

const partnerNavItems = [
    { label: "Home", href: "/" },
    { label: "Pending Request", href: "/partner/pending-request" },
    { label: "Bookings", href: "/partner/bookings" },
    { label: "Active Ride", href: "/partner/active-rides" },
];

export default function Navbar() {

    const pathName = usePathname();
    const router = useRouter();

    const [authOpen, setAuthOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [openMenu, setOpenMenu] = useState(false);

    const [pendingCount, setPendingCount] = useState(0);

    const { userData } = useSelector((state: RootState) => state.user);
    const dispatch = useDispatch<AppDispatch>();

    //logOut
    const handleLogout = async () => {
        await signOut({ redirect: false });

        dispatch(setUserData(null));
        setProfileOpen(false);
    };

    //partner pending request count
    useEffect(() => {
        if (userData?.role !== "partner") return;

        const socket = getSocket();

        const fetchPendingCount = async () => {
            try {
                const res = await axios.get("/api/partner/bookings/pending-request-count");
                setPendingCount(res.data.count);
            } catch (error) {
                console.error("Failed to fetch pending count:", error);
            }
        };

        const events = ["new-booking", "cancel-booking", "accept-booking", "reject-booking", "connect"];

        events.forEach((e) => socket.on(e, fetchPendingCount));
        fetchPendingCount();

        return () => {
            events.forEach((e) => socket.off(e, fetchPendingCount));
        };
    }, [userData?.role]);


    useEffect(() => {
        const socket = getSocket();
        socket.on("new-booking", (data) => {

            setPendingCount(prevCount => prevCount + 1);

        });
        return () => {
            socket.off("new-booking")
        }
    }, [userData]);

    return (
        <>
            <motion.nav
                initial={{ opacity: 0, y: -60 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className={`fixed top-3 left-1/2 -translate-x-1/2 
                w-[94%] md:w-[86%]
                rounded-full
                bg-[#0B0B0B] text-white 
                shadow-[0_15px_50px_0px_rgba(0,0,0,0.7)] 
                z-50 py-3 
               `}
            >


                <div className="max-w-7xl mx-auto px-4 md:px-8 flex items-center justify-between ">
                    <Image
                        src="/logo/nextryde.png"
                        alt="NextRyde Logo"
                        width={110}
                        height={50}
                        priority
                    />

                    <div className="hidden md:flex items-center justify-center gap-8 ">
                        {userData?.role === "partner" ? (
                            <>
                                {partnerNavItems.map((item, index) => {
                                    const active = pathName === item.href;

                                    return (
                                        <Link
                                            key={index}
                                            href={item.href}
                                            className={`relative text-sm font-medium transition ${active
                                                ? "text-white"
                                                : "text-stone-400 hover:text-white"
                                                }`}
                                        >
                                            {item.label}

                                            {item.label === "Pending Request" && pendingCount > 0 && (
                                                <span className="absolute -top-2 -right-4 w-4 h-4 rounded-full bg-white text-black font-bold text-center justify-center">
                                                    {pendingCount}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </>

                        ) :
                            navItems.map((item, index) => {
                                let href;
                                if (item == "Home") {
                                    href = `/`
                                } else {
                                    href = `/${item.toLowerCase()}`
                                }
                                const active = href == pathName;
                                return (
                                    <Link key={index} href={href}
                                        className={`text-sm font-medium transition 
                                ${active ? "text-white" : "text-stone-400 hover:text-white"}`} >
                                        {item}
                                    </Link>
                                )
                            })
                        }

                    </div>



                    <div className="flex items-center gap-3 relative">
                        <div className="hidden md:block relative">
                            {!userData ? (
                                <Button variant="ghost" className="rounded-full"
                                    onClick={() => setAuthOpen(true)}>
                                    Log in
                                </Button>

                            ) : (
                                <>
                                    {/* Profile popover */}
                                    <Button variant="secondary" className="rounded-full"
                                        onClick={() => setProfileOpen(p => !p)}>
                                        {userData.name?.charAt(0).toUpperCase()}
                                    </Button>

                                    <AnimatePresence>
                                        {profileOpen && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -10 }}
                                                transition={{ duration: 0.5, ease: "easeOut" }}
                                                className={`absolute top-14 right-0 w-75 bg-white text-black rounded-2xl
                                                     shadow-xl border `}
                                            >
                                                <div className="p-5">
                                                    <p className="font-semibold text-lg">{userData.name}</p>
                                                    <p className="text-xs uppercase text-stone-500 mb-4">{userData.role}</p>

                                                    {userData.role == "user" && (
                                                        <div className="w-full flex items-center gap-3 py-3
                                                                         hover:bg-stone-100 rounded-xl cursor-pointer "
                                                            onClick={() => router.push("/partner/onboarding/vehicle")}
                                                        >
                                                            <div className="flex -space-x-2">

                                                                <div className="w-6 h-6 rounded-full bg-black text-white
                                                                flex items-center justify-center">
                                                                    <Bike size={14} />
                                                                </div>
                                                                <div className="w-6 h-6 rounded-full bg-black text-white
                                                                flex items-center justify-center">
                                                                    <Car size={14} />
                                                                </div>
                                                                <div className="w-6 h-6 rounded-full bg-black text-white
                                                                flex items-center justify-center">
                                                                    <Truck size={14} />
                                                                </div>

                                                            </div>

                                                            Become a Partner
                                                            <ChevronRight size={16} className="ml-auto" />
                                                        </div>
                                                    )}

                                                    <Button variant="outline" className="w-full rounded-xl mt-2 "
                                                        onClick={handleLogout}>
                                                        <LogOut size={16} />
                                                        Log Out
                                                    </Button>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </>
                            )}
                        </div>

                        {/* mobile responsive view */}
                        <div className="md:hidden ">
                            {!userData ? (
                                <Button variant="ghost" className="rounded-full"
                                    onClick={() => setAuthOpen(true)}>
                                    Log in
                                </Button>

                            ) : (
                                <>
                                    {/* Profile popover */}
                                    <Button variant="secondary" className="rounded-full"
                                        onClick={() => setProfileOpen(p => !p)}>
                                        {userData.name?.charAt(0).toUpperCase()}
                                    </Button>
                                </>
                            )}
                        </div>

                        <button className="md:hidden" onClick={() => setOpenMenu(p => !p)}>
                            {openMenu ? <X /> : <TableOfContents />}
                        </button>
                    </div>
                </div>


            </motion.nav >

            {/* mobile view */}
            <AnimatePresence>
                {openMenu && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.4 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setOpenMenu(false)}
                            className="fixed inset-0 bg-black z-30 md:hidden"
                        />

                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.2 }}
                            className={` fixed top-18.5 left-1/2 -translate-x-1/2 w-[92%]
                            bg-[#0B0B0B] rounded-2xl shadow-2xl
                        z-40 md:hidden overflow-hidden
                        `}>
                            <div className="flex flex-col divide-y divide-gray-500">
                                {userData?.role === "partner" ? (
                                    partnerNavItems.map((item, index) => {
                                        const active = pathName === item.href;

                                        return (
                                            <Link
                                                key={index}
                                                href={item.href}
                                                onClick={() => setOpenMenu(false)}
                                                className={`relative px-6 py-4 text-sm font-medium transition ${active
                                                    ? "text-white bg-white/10"
                                                    : "text-stone-400 hover:text-white hover:bg-white/5"
                                                    }`}
                                            >
                                                {item.label}

                                                {item.label === "Pending Request" && pendingCount > 0 && (
                                                    <span className="ml-3 inline-flex items-center justify-center w-5 h-5 rounded-full bg-white text-black text-xs font-bold">
                                                        {pendingCount}
                                                    </span>
                                                )}
                                            </Link>
                                        );
                                    })
                                ) : (
                                    navItems.map((item, index) => {
                                        let href;

                                        if (item === "Home") {
                                            href = "/";
                                        } else {
                                            href = `/${item.toLowerCase()}`;
                                        }

                                        const active = href === pathName;

                                        return (
                                            <Link
                                                key={index}
                                                href={href}
                                                onClick={() => setOpenMenu(false)}
                                                className={`px-6 py-4 text-sm font-medium transition ${active
                                                    ? "text-white bg-white/10"
                                                    : "text-stone-400 hover:text-white hover:bg-white/5"
                                                    }`}
                                            >
                                                {item}
                                            </Link>
                                        );
                                    })
                                )}
                            </div>

                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {profileOpen && userData && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.4 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setProfileOpen(false)}
                            className="fixed inset-0 bg-black z-30 md:hidden"
                        />

                        <motion.div
                            initial={{ y: 400 }}
                            animate={{ y: 0 }}
                            exit={{ y: 400 }}
                            transition={{ type: "spring", damping: 25 }}
                            className="fixed inset-x-0 bottom-0  bg-white rounded-t-3xl shadow-2xl z-50 md:hidden"
                        >
                            <div className="p-5">
                                <p className="font-semibold text-lg">{userData.name}</p>
                                <p className="text-xs uppercase text-stone-500 mb-4">{userData.role}</p>

                                {userData.role == "user" && (
                                    <div className="w-full flex items-center gap-3 py-3
                                                        hover:bg-stone-100 rounded-xl cursor-pointer"
                                        onClick={() => router.push("/partner/onboarding/vehicle")}
                                    >
                                        <div className="flex -space-x-2">

                                            <div className="w-6 h-6 rounded-full bg-black text-white
                                                                flex items-center justify-center">
                                                <Bike size={14} />
                                            </div>
                                            <div className="w-6 h-6 rounded-full bg-black text-white
                                                                flex items-center justify-center">
                                                <Car size={14} />
                                            </div>
                                            <div className="w-6 h-6 rounded-full bg-black text-white
                                                                flex items-center justify-center">
                                                <Truck size={14} />
                                            </div>

                                        </div>

                                        Become a Partner
                                        <ChevronRight size={16} className="ml-auto" />
                                    </div>
                                )}

                                <Button variant="outline" className="w-full rounded-xl mt-2 "
                                    onClick={handleLogout}>
                                    <LogOut size={16} />
                                    Log Out
                                </Button>
                            </div>
                        </motion.div>

                    </>
                )}
            </AnimatePresence>

            <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
        </>
    );
}
