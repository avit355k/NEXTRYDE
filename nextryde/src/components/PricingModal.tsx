import { IVehicle } from "@/models/vehicle.model";
import { ImagePlus, IndianRupee } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import axios from "axios";


type PricingType = {
    open: boolean;
    onClose: (a: boolean) => void;
    data: IVehicle | null;
};


export default function PricingModal({ open, onClose, data }: PricingType) {
    const [image, setImage] = useState<File | null>(null);
    const [previewImage, setPreviewImage] = useState<string | null>(null);


    const [baseFare, setBaseFare] = useState("");
    const [pricePerKM, setPricePerKM] = useState("");
    const [waitingCharge, setWaitingCharge] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        return () => {
            if (previewImage) URL.revokeObjectURL(previewImage);
        };
    }, [previewImage]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setImage(file);
        setPreviewImage(URL.createObjectURL(file));

        // Allow selecting the same file again
        e.target.value = "";
    };

    const handleSubmit = async () => {
        try {
            setLoading(true);

            const formData = new FormData()
            formData.append("baseFare", baseFare);
            formData.append("pricePerKM", pricePerKM);
            formData.append("waitingCharge", waitingCharge);
            if (image) formData.append("image", image);

            const { data } = await axios.post("/api/partner/onboarding/pricing", formData);

            onClose(false);
        } catch (error: any) {
            console.log(error?.response?.data?.message ?? error.message ?? error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (!open) return;

        const fetchPricing = async () => {
            try {
                const { data } = await axios.get(
                    "/api/partner/onboarding/pricing"
                );

                const vehicle = data.vehicle;

                setBaseFare(
                    vehicle.baseFare !== undefined
                        ? String(vehicle.baseFare)
                        : ""
                );

                setPricePerKM(
                    vehicle.pricePerKM !== undefined
                        ? String(vehicle.pricePerKM)
                        : ""
                );

                setWaitingCharge(
                    vehicle.waitingCharge !== undefined
                        ? String(vehicle.waitingCharge)
                        : ""
                );

                if (vehicle.imageUrl) {
                    setPreviewImage(vehicle.imageUrl);
                }
            } catch (error: any) {
                console.error(
                    error?.response?.data?.message ??
                    error.message ??
                    error
                );
            }
        };

        fetchPricing();
    }, [open]);

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4 overflow-y-auto"
                >
                    <motion.div
                        initial={{ scale: 0.5 }}
                        animate={{ scale: 1 }}
                        className="bg-white w-full max-w-lg max-h-[90vh] rounded-3xl shadow-2xl overflow-y-auto"
                    >
                        <div className="p-4 border-b">
                            <h2 className="text-xl font-bold">Pricing Modal</h2>
                        </div>

                        <div className="space-y-6 p-4">
                            <label className="relative h-44 border-2 border-dashed rounded-2xl flex items-center justify-center cursor-pointer overflow-hidden">
                                {!previewImage ? (
                                    <ImagePlus size={28} />
                                ) : (
                                    <img
                                        src={previewImage}
                                        alt="Pricing"
                                        className="absolute inset-0 h-full w-full object-cover rounded-2xl"
                                    />
                                )}

                                <input
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    onChange={handleFileChange}
                                />
                            </label>

                            <div>
                                <p className="text-sm font-semibold mb-1">Base Fare</p>
                                <div className="flex items-center gap-2 border rounded-xl px-4 py-3 bg-white">
                                    <IndianRupee size={18} />
                                    <input type="text" value={baseFare}
                                        placeholder="Base Fare"
                                        onChange={(e) => setBaseFare(e.target.value)}
                                        className="w-full outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <p className="text-sm font-semibold mb-1">Price Per KM</p>
                                <div className="flex items-center gap-2 border rounded-xl px-4 py-3 bg-white">
                                    <input type="text" value={pricePerKM}
                                        placeholder="Price Per Km"
                                        onChange={(e) => setPricePerKM(e.target.value)}
                                        className="w-full outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <p className="text-sm font-semibold mb-1">Waiting Charge</p>
                                <div className="flex items-center gap-2 border rounded-xl px-4 py-3 bg-white">
                                    <input type="text" value={waitingCharge}
                                        placeholder="Waiting Charge"
                                        onChange={(e) => setWaitingCharge(e.target.value)}
                                        className="w-full outline-none"
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="space-y-6">
                            <div className="p-4 border-t flex flex-col sm:flex-row gap-3 shrink-0">
                                <Button className="w-full sm:flex-1" onClick={handleSubmit} disabled={loading}>
                                    {loading ? "Submitting..." : "Submit"}
                                </Button>
                                <Button variant="secondary" className="w-full sm:flex-1" onClick={() => onClose(false)}>
                                    Cancel
                                </Button>
                            </div>
                        </div>
                    </motion.div>

                </motion.div>
            )}
        </AnimatePresence>
    );
}