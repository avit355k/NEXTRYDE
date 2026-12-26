"use client";


import { getSocket } from "@/lib/socket";
import axios from "axios";
import { Send, Sparkle, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

type message = {
    _id: string;
    bookingId: string,
    sender: "user" | "driver",
    text: string,
    timestamp: string
}

export default function RideChat({ currentRole, bookingId, userName, driverName }: any) {

    const otherName = currentRole === "driver" ? userName : driverName;
    const myName = currentRole === "driver" ? driverName : userName;

    const [messages, setMessages] = useState<message[]>([]);
    const [text, setText] = useState("");
    const [suggestions, setSuggestions] = useState<string[]>([]);

    const [showAI, setShowAI] = useState(true);
    const [aiLoading, setAiLoading] = useState(false);
    const [lastMessage, setLastMessage] = useState('');

    const listRef = useRef<HTMLDivElement>(null);


    //format name for showing in chatbar header
    const formattedName = otherName
        ?.toLowerCase()
        .replace(/\b\w/g, (char: string) => char.toUpperCase());

    // Latest message received from the other person
    const latestIncomingMessage = [...messages]
        .reverse()
        .find((msg) => msg.sender !== currentRole)?.text || "";

    // Add a message only once
    const addMessage = (msg: message) => {
        setMessages((prev) =>
            prev.some((m) => m._id === msg._id) ? prev : [...prev, msg],
        );
    };

    // Fetch all chat messages
    const getAllMsgs = async () => {
        try {
            const { data } = await axios.get("/api/chat/get-all", {
                params: { bookingId }
            });
            setMessages(data.messages || []);
            // setLastMessage(data.messages[data.messages.length - 1]?.text || '');

        } catch (error) {
            console.error("Get Messages Error:", error);
        }
    };

    // Send message
    const sendMsg = async () => {
        if (!text.trim()) return;
        const messageText = text.trim();
        try {
            const { data } = await axios.post("/api/chat/send", {
                sender: currentRole,
                text: messageText,
                bookingId
            });
            // Send the saved message, so both sides have the same _id and timestamp
            const savedMsg: message = { ...data.msg, bookingId };

            addMessage(savedMsg);
            getSocket().emit("chat-message", savedMsg);
            // setMessages((prev) => [...prev, data.msg]);

            setText("");
            setSuggestions([]);
            setShowAI(false);

        } catch (error) {
            console.error("Send Message Error:", error);
        }
    };

    // Generate AI suggestions
    const getAISuggestions = async () => {
        if (!latestIncomingMessage || aiLoading) return;

        setShowAI(true);
        setAiLoading(true);
        setSuggestions([]);

        try {
            const { data } = await axios.post(
                "/api/chat/ai-suggestions",
                {
                    role: currentRole.toUpperCase(),
                    lastMessage: latestIncomingMessage,
                }
            );

            console.log("AI Suggestions:", data.suggestions);
            setSuggestions(data.suggestions || []);
        } catch (error) {
            console.error("AI Suggestions Error:", error);
            setSuggestions([]);
        } finally {
            setAiLoading(false);
        }
    };
    // Fetch messages when booking changes
    useEffect(() => {
        if (bookingId) {
            setMessages([]);
            setSuggestions([]);
            setShowAI(false);
            getAllMsgs();
        }
    }, [bookingId]);

    // Listen for incoming messages via socket
    useEffect(() => {
        if (!bookingId) return;
        const socket = getSocket();

        const joinRide = () => socket.emit("join-ride", { bookingId });

        const onMessage = (msg: message) => {
            if (String(msg.bookingId) === String(bookingId)) addMessage(msg);
        };

        // After a reconnect, rejoin and load anything that was missed
        const onConnect = () => {
            joinRide();
            getAllMsgs();
        };

        socket.on("chat-message", onMessage);
        socket.on("connect", onConnect);
        if (socket.connected) joinRide();

        return () => {
            // pass the handler, so other listeners are not removed
            socket.off("chat-message", onMessage);
            socket.off("connect", onConnect);
        };
    }, [bookingId]);

    // Scroll to the newest message
    useEffect(() => {
        const list = listRef.current;
        list?.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
    }, [messages]);

    // Format message timestamp
    const formatTime = (timestamp: string) => {
        const date = new Date(timestamp);
        const hours = date.getHours();
        const minutes = date.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const formattedHours = hours % 12 || 12;
        const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
        return `${formattedHours}:${formattedMinutes} ${ampm}`;
    }

    return (
        <div className="flex flex-col h-full min-h-0 bg-white rounded-2xl overflow-hidden border border-zinc-100">
            {/* Chat Header */}
            <div className="flex items-center shrink-0 gap-3 px-4 py-3 bg-white border-b border-zinc-100">
                <div className="relative flex shrink-0">
                    <div className="w-9 h-9 rounded-full bg-zinc-950 flex items-center justify-center text-white text-xs font-bold">
                        {otherName.charAt(0).toUpperCase()}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-white" />
                </div>

                <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-zinc-900 leading-none">{formattedName}</p>
                    <p className="text-[11px] text-emerald-500 font-semibold mt-0.5">active now</p>
                </div>


            </div>

            {/* Messages */}
            <div  ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-zinc-50"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
                <style>{`div::webkit-scrollbar { display: none; }`}</style>
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full gap-3 py-16">
                        <div className="w-12 h-12 rounded-2xl bg-zinc-100 flex items-center justify-center">
                            <Send size={18} className=" text-zinc-400" />
                        </div>
                        <p className="text-zinc-400 font-medium">no messages yet</p>
                        <p className="text-zinc-300 text-xs">start the conversation below</p>
                    </div>
                )}

                {messages.map((msg) => {
                    const isMine = msg.sender.toString() === currentRole.toString();

                    return (
                        <motion.div
                            key={msg._id}
                            initial={{ opacity: 0, y: 8, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                            className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"} `}
                        >
                            <div className={`max-w-[72%] px-3.5 py-2.5 text-sm  leading-relaxed rounded-2xl shadow-sm
                                ${isMine ? "bg-zinc-950 text-white rounded-br-sm "
                                    : "bg-white border border-zinc-200 text-zinc-950 rounded-bl-sm"}`}
                            >
                                <p className="wrap-break-word">{msg.text}</p>
                                <span className="text-xs text-zinc-400 ml-2">{formatTime(msg.timestamp)}</span>
                            </div>
                        </motion.div>
                    )
                })}

            </div>

            {/* AI Suggestions */}
            <AnimatePresence>
                {showAI && messages.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className="shrink-0 overflow-hidden bg-zinc-50 border-t border-zinc-100"
                    >
                        <div className="px-4 pt-3 pb-2">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-1.5">
                                    <Sparkle size={12} className="text-violet-500" />
                                    <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                                        AI Suggestions
                                    </span>
                                </div>
                                <button onClick={() => setShowAI(false)}>
                                    <X size={14} className="text-zinc-400 hover:text-zinc-600" />
                                </button>
                            </div>
                        </div>


                        {aiLoading ? (
                            <div className="flex flex-col gap-1.5">
                                {[1, 2, 3, 4].map((index) => (
                                    <div key={index} className="h-3 bg-zinc-200 rounded-full animate-pulse mx-4" />
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col gap-1.5">
                                {suggestions.map((sugs, index) => (
                                    <motion.button
                                        key={`${index}-${sugs}`}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={() => { setText(sugs); setShowAI(false) }}
                                        className="text-left text-sm text-zinc-700 bg-zinc-50 hover:bg-violet-50
                                        hover:text-violet-700 border border-zinc-100
                                        hover:border-violet-200 px-3 py-2 rounded-xl transition-all"
                                    >
                                        {sugs}
                                    </motion.button>
                                ))}

                                {!suggestions.length && (
                                    <p className="text-xs text-zinc-400 pb-2">
                                        No suggestions available.
                                    </p>
                                )}

                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Chat Input */}
            <div className="shrink-0 px-4 pb-4 pt-2 bg-white">
                <div className="flex items-center gap-2 bg-zinc-100 rounded-2xl pl-3 pr-1.5 py-1.5">
                    {/* AI Button */}
                    {messages.length > 0 && (
                        <motion.button
                            whileTap={{ scale: 0.9 }}
                            onClick={getAISuggestions}
                            disabled={!latestIncomingMessage || aiLoading}
                            className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center transition-all ${showAI
                                ? "bg-white text-violet-500 hover:bg-violet-50 border border-zinc-200 hover:border-violet-200"
                                : "bg-violet-600 text-white"
                                } disabled:opacity-40 disabled:cursor-not-allowed`}
                            title="AI quick replies"
                        >
                            <Sparkle size={15} />
                        </motion.button>
                    )}

                    <input
                        type="text"
                        placeholder="Type a message..."
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                sendMsg();
                            }
                        }}
                        className="flex-1 bg-transparent text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none py-1.5 min-w-0"
                    />
                    <motion.button
                        whileTap={{ scale: 0.88 }}
                        onClick={() => { sendMsg() }}
                        disabled={!text.trim()}
                        className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center transition-all
                                 ${text.trim() ? "bg-zinc-950 text-white hover:bg-zinc-800" :
                                "bg-transparent text-zinc-300 cursor-not-allowed "
                            }`}

                    >
                        <Send size={14} />
                    </motion.button>
                </div>
            </div>
        </div>

    );
}