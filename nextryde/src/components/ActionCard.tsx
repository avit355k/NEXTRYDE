"use client";

import { Button } from "./ui/button";


export default function ActionCard({ icon, title, button, onClick }: any) {
    return (
        <div className="bg-white rounded-2xl  md:rounded-3xl p-5 sm:p-6 md:p-8 shadow-lg border flex flex-col 
        sm:flex-row justify-between items-start sm:items-center gap-5"
        >
            <div className="flex items-center gap-4">
                <div className="bg-black text-white p-3 md:p-4 rounded-xl shrink-0">{icon}</div>
                <div className="text-base sm:text-lg md:text-xl font-semibold">{title}</div>
            </div>

            <Button onClick={onClick}>{button}</Button>
        </div>
    );
}