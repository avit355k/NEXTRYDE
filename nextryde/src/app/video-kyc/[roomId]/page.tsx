"use client";

import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";

import { RootState } from "@/redux/store";
import { ZegoUIKitPrebuilt } from "@zegocloud/zego-uikit-prebuilt";

import { CheckCircle, Mic, MicOff, PhoneOff, Video, VideoOff, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import axios from "axios";
import { AnimatePresence, motion } from "motion/react";

export default function Page() {

  const { userData } = useSelector((state: RootState) => state.user);
  const { roomId } = useParams();
  const router = useRouter();


  const containerRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLVideoElement>(null);

  const joiningRef = useRef(false);

  const [joined, setJoined] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [loading, setLoading] = useState(false);

  const [reason, setReason] = useState("");
  const [aLoading, setALoading] = useState(false);
  const [rLoading, setRLoading] = useState(false);

  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);

  // Get local camera and microphone preview
  useEffect(() => {
    if (joined) return;

    let localstream: MediaStream | null = null;
    const init = async () => {
      try {
        localstream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });

        setStream(localstream);
        if (previewRef.current) {
          previewRef.current.srcObject = localstream;
        }
      } catch (error) {
        console.log(error);
      }
    };

    init();

  }, []);

  const toggleCamera = () => {
    if (!stream) return;

    stream.getVideoTracks().forEach((track) => track.enabled = !isCameraOn);
    setIsCameraOn(!isCameraOn);
  };

  const toggleMic = () => {
    if (!stream) return;

    stream.getAudioTracks().forEach((track) => track.enabled = !isMicOn);
    setIsMicOn(!isMicOn);
  };

  const handleApprove = async () => {
    setALoading(true);
    try {
      const { data } = await axios.post("/api/admin/video-kyc/complete", { roomId, action: "approved" });

      console.log(data);
      setALoading(false);
      router.push("/");
    } catch (error: any) {
      console.error(error.response.data.message);
      setALoading(false);
    }
  };

  const handleRejected = async () => {
    setRLoading(true);
    try {
      const { data } = await axios.post("/api/admin/video-kyc/complete", { roomId, action: "rejected", reason: reason.trim() });

      console.log(data);
      setReason("");
      setShowRejectModal(false);
      router.push("/");
    } catch (error: any) {
      console.error(
        error.response?.data?.message || "Failed to reject partner"
      );
      setRLoading(false);
    } finally {
      setRLoading(false);
    }
  };

  // Start Zego video call
  const startCall = async () => {
    if (joiningRef.current || joined) {
      return;
    }

    if (!containerRef.current) {
      return;
    }

    if (!userData?._id) {
      console.error("User is not logged in or user ID is missing.");
      return;
    }

    joiningRef.current = true;
    setLoading(true);

    const displayName = userData.role === "admin" ? "Admin" : `${userData.name} (${userData.email})`

    try {
      const appID = Number(process.env.NEXT_PUBLIC_ZEGO_APP_ID);
      const serverSecret = process.env.NEXT_PUBLIC_ZEGO_SERVER_SECRET;

      if (!appID || !serverSecret) {
        console.error("Zego environment variables are missing.");
        joiningRef.current = false;
        setLoading(false);
        return;
      }

      const userID = userData._id.toString();

      const kitToken = ZegoUIKitPrebuilt.generateKitTokenForTest(
        appID,
        serverSecret,
        roomId?.toString()!,
        userID,
        displayName
      );
      const zp = ZegoUIKitPrebuilt.create(kitToken);

      zp.joinRoom({
        container: containerRef.current,
        scenario: {
          mode: ZegoUIKitPrebuilt.OneONoneCall,
        },
        showPreJoinView: true
      });

      setJoined(true);
      setLoading(false);

    } catch (error) {
      console.error("Failed to start Zego call:", error);

      joiningRef.current = false;
    } finally {
      setLoading(false);
    }
  };

  return (

    <div className="min-h-screen bg-black text-white flex flex-col">

      <div className="px-6 py-4 border-b border-white/10 flex flex-col sm:flex-row justify-between">

        <div>
          <Image src={"/logo/nextryde.png"} alt="logo" width={110} height={50} priority />
          <p className="text-xs text-gray-400">{userData?.role === "admin" ? "admin verification" : "partner video kyc"}</p>
        </div>

        {joined && (
          <div className="flex flex-wrap gap-4">
            {userData?.role === "admin" && (
              <div className="flex gap-3">
                <Button variant="default" className="flex items-center gap-2"
                  onClick={() => setShowApproveModal(true)}
                >
                  <CheckCircle size={18} /> Approve
                </Button>
                <Button variant="destructive" className="flex items-center gap-2"
                  onClick={() => setShowRejectModal(true)}
                >
                  <XCircle size={18} /> Reject
                </Button>
              </div>
            )}
            <Button variant="destructive" className="flex items-center gap-2" onClick={() => router.push("/")}>
              <PhoneOff size={18} /> End Call
            </Button>
          </div>
        )}

      </div>

      <div className="flex-1 relative">

        <div ref={containerRef} className={`absolute inset-0 ${joined ? "block" : "hidden"}`} />

        {!joined && (
          <div className="h-full flex items-center justify-center px-4 py-10">
            <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-white/5">
                <video ref={previewRef}
                  autoPlay
                  playsInline
                  className="w-full h-75 sm:h-100 object-cover" />

                {!isCameraOn && (
                  <div className="absolute inset-0 bg-zinc-800 flex items-center justify-center">
                    <VideoOff size={40} />
                  </div>
                )}

              </div>

              <div className="space-y-6 text-center lg:text-left">
                <h1 className="text-3xl sm:text-4xl font-bold">
                  Secure Video KYC
                </h1>
                <div className="flex justify-center lg:justify-start gap-6">
                  <button
                    className="rounded-full w-14 h-14 flex items-center justify-center bg-white text-black"
                    onClick={toggleCamera}
                  >
                    {isCameraOn ? <Video /> : <VideoOff />}
                  </button>
                  <button
                    className="rounded-full w-14 h-14 flex items-center justify-center bg-white text-black"
                    onClick={toggleMic}
                  >
                    {isMicOn ? <Mic /> : <MicOff />}
                  </button>
                </div>
                <Button className="w-full h-10"
                  onClick={startCall}
                  disabled={loading}
                >
                  {loading ? "Connecting" : "Join Secure Call"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showApproveModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              transition={{ duration: 0.2 }}
              className="relative bg-[#111] w-full max-w-md rounded-2xl shadow-xl p-6 border border-white/10"
            >
              <button
                type="button"
                className="absolute top-4 right-4 text-gray-400 hover:text-white transition"
                onClick={() => setShowApproveModal(false)}
                disabled={aLoading}
              >
                <X size={18} />
              </button>

              <div className="pr-8">
                <h2 className="text-lg font-semibold text-white">
                  Confirm Approval
                </h2>

                <p className="text-sm text-gray-400 mt-2 leading-relaxed">
                  Are you sure you want to approve this partner? Once approved,
                  they will be able to continue with the partner onboarding process.
                </p>
              </div>

              <div className="flex gap-3 mt-6">
                <Button
                  variant="secondary"
                  className="flex-1"
                  disabled={aLoading}
                  onClick={() => setShowApproveModal(false)}
                >
                  Cancel
                </Button>

                <Button
                  className="flex-1"
                  disabled={aLoading}
                  onClick={handleApprove}
                >
                  {aLoading ? "Processing..." : "Approve"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>


      <AnimatePresence>
        {showRejectModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              transition={{ duration: 0.2 }}
              className="relative bg-[#111] w-full max-w-md rounded-2xl shadow-xl p-6 border border-white/10"
            >
              <button
                type="button"
                className="absolute top-4 right-4 text-gray-400 hover:text-white transition"
                onClick={() => setShowRejectModal(false)}
                disabled={rLoading}
              >
                <X size={18} />
              </button>

              <div className="pr-8">
                <h2 className="text-lg font-semibold text-white">
                  Confirm Rejection
                </h2>

                <p className="text-sm text-gray-400 mt-2 leading-relaxed">
                  Are you sure you want to reject this partner? This action will
                  mark the partner application as rejected.
                </p>

                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter rejection reason..."
                  className="w-full bg-white/10 border border-white/20 rounded-xl p-3 mt-2 mb-2 text-sm text-white placeholder:text-gray-500 outline-none focus:border-white/40 resize-none"
                  rows={4}
                />
              </div>

              <div className="flex gap-3 mt-6">
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  disabled={rLoading}
                  onClick={() => setShowRejectModal(false)}
                >
                  Cancel
                </Button>

                <Button
                  type="button"
                  variant="destructive"
                  className="flex-1"
                  disabled={rLoading}
                  onClick={handleRejected}
                >
                  {rLoading ? "Processing..." : "Reject"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>


    </div>
  );
}