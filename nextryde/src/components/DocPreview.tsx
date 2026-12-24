"use client"

import { useState } from "react";
import { X, ExternalLink, FileText } from "lucide-react";


interface DocsProps {
    label: string,
    url?: string;
}

export default function DocPreview({ label, url }: DocsProps) {
    const [isOpen, setIsOpen] = useState(false);

    const isImage = url?.match(/\.(jpeg|jpg|png|webp)$/i);
    const isPdf = url?.match(/\.pdf$/i);

    return (
        <>
            <div className="bg-gray-50 rounded-2xl border overflow-hidden shadow-sm">
                <div className="px-4 py-2 border-b text-sm font-semibold">
                    {label}
                </div>
                <div className="h-48 flex items-center justify-center bg-white">
                    {!url && <span className="text-xs text-gray-400">  Image Not Uploaded</span>}

                    {isImage ? (
                        <button
                            type="button"
                            onClick={() => setIsOpen(true)}
                            className="w-full h-full cursor-pointer"
                        >
                            <img src={url} alt={label} className="w-full h-full object-cover" />
                        </button>
                    ) : isPdf ? (
                        <button
                            type="button"
                            onClick={() => setIsOpen(true)}
                            className="w-full h-full flex flex-col items-center justify-center gap-3 cursor-pointer hover:bg-gray-50 transition"
                        >
                            <iframe src={url} title={label} className="w-full h-full" />
                        </button>

                    ) : (
                        <button
                            type="button"
                            onClick={() => setIsOpen(true)}
                            className="text-sm text-blue-600 hover:underline"
                        >
                            View Document
                        </button>
                    )}
                </div>
            </div>

            {/* Full Screen Viewer */}
            {
                isOpen && url && (
                    <div
                        className="fixed inset-0 z-9999 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
                        onClick={() => setIsOpen(false)}
                    >
                        {/* Close Button */}
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="absolute top-5 right-5 z-10 w-10 h-10 rounded-full bg-white/90 flex items-center justify-center hover:bg-white transition"
                        >
                            <X size={20} />
                        </button>

                        {/* Open in New Tab */}
                        <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="absolute top-5 right-18 z-10 w-10 h-10 rounded-full bg-white/90 flex items-center justify-center hover:bg-white transition"
                        >
                            <ExternalLink size={18} />
                        </a>

                        {/* Document Name */}
                        <div className="absolute top-6 left-6 z-10">
                            <span className="bg-black/60 text-white px-4 py-2 rounded-full text-sm font-medium">
                                {label}
                            </span>
                        </div>

                        {/* Preview */}
                        <div
                            className="relative w-full h-full max-w-6xl max-h-[90vh] flex items-center justify-center"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {isImage ? (
                                <img
                                    src={url}
                                    alt={label}
                                    className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                                />
                            ) : isPdf ? (
                                <iframe
                                    src={url}
                                    title={label}
                                    className="w-full h-full max-h-[90vh] rounded-lg bg-white shadow-2xl"
                                />
                            ) : (
                                <div className="bg-white rounded-xl p-8 text-center">
                                    <FileText
                                        size={48}
                                        className="mx-auto mb-4 text-gray-500"
                                    />

                                    <p className="text-gray-700 mb-4">
                                        This document cannot be previewed.
                                    </p>

                                    <a
                                        href={url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-blue-600 hover:underline"
                                    >
                                        Open Document
                                    </a>
                                </div>
                            )}
                        </div>
                    </div>
                )
            }
        </>
    );
}
