"use client"
import { useState } from "react";
import Hero from "./Hero";
import VehicleSlider from "./VehicleSlider";
import AuthModal from "./AuthModal";

export default function PublicHome() {
    const [authOpen, setAuthOpen] = useState(false);

    return (
        <>
            <Hero onAuthRequired={() => setAuthOpen(true)} />
            <VehicleSlider />
            <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
        </>
    );
};