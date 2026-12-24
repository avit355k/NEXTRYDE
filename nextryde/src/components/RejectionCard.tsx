"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "./ui/button";

export default function RejectionCard({ title, reason, actionLabel, onAction }: any) {
    return (
        <div className="bg-red-50 border border-red-200 rounded-2xl md:rounded-3xl p-5 sm:p-6 md:p-8 space-y-8">
            <div className="flex items-center gap-2 text-red-600 font-semibold text-sm sm:text-base">
                <AlertTriangle size={18} />
                {title}
            </div>

            <div className="bg-white border rounded-xl p-4 text-sm sm:text-base">
                {reason}
            </div>

            {onAction && (
                <Button variant="outline" onClick={onAction}>
                    {actionLabel || "retry"}
                </Button>
            )}
        </div>
    );
}