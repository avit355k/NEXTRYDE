
import "dotenv/config";

import mongoose from "mongoose";
import express from "express";
import http from "http";
import { Server } from "socket.io";
import { User } from "./models/user.model.js";

const app = express();
const server = http.createServer(app);

const port = process.env.PORT || 8000;

app.use(express.json());

const connectDb = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("MongoDB Connected");
    } catch (error) {
        console.error("DB connection error:", error);
        process.exit(1);
    }
};

const io = new Server(server, {
    cors: {
        origin: process.env.NEXT_BASE_URL,
        methods: ["GET", "POST"],
        credentials: true,
    },
});

// Latest driver location per ride: bookingId -> { latitude, longitude }
// Kept in memory, so it resets when the server restarts
const lastLocations = new Map();

io.on("connection", (socket) => {
    console.log("Socket connected:", socket.id);

    socket.on("identity", async (userId) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(userId)) return;

            socket.data.userId = String(userId);

            // Join user room
            socket.join(`user:${userId}`);

            // Save latest socket ID
            await User.findByIdAndUpdate(userId, {
                socketId: socket.id,
                isOnline: true,
            });

            console.log("Identity registered:", userId);
            console.log("Socket ID:", socket.id);

        } catch (error) {
            console.error("Identity error:", error);
        }
    });

    socket.on("update-location", async (payload) => {
        try {
            const userId = socket.data.userId;

            if (!userId) return;

            const { latitude, longitude } = payload || {};
            if (
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude)
            ) return;

            await User.findByIdAndUpdate(userId, {
                location: {
                    type: "Point",
                    coordinates: [longitude, latitude],
                },
            });

        } catch (error) {
            console.error("Location error:", error);
        }
    });

    for (const event of ["new-booking", "accept-booking", "reject-booking", "cancel-booking", "confirm-booking"]) {
        socket.on(event, (payload) => {
            const { to, bookingId } = payload || {};
            if (!mongoose.Types.ObjectId.isValid(to)) return;
            if (!mongoose.Types.ObjectId.isValid(bookingId)) return;

            socket.to(`user:${to}`, `user:${socket.data.userId}`).emit(event, { bookingId });
        });
    }

    socket.on("join-ride", (payload) => {
        const bookingId = payload?.bookingId;
        if (!mongoose.Types.ObjectId.isValid(bookingId)) return;

        socket.data.bookingId = String(bookingId);
        socket.join(`ride-${bookingId}`);
        console.log("join-ride", bookingId);

        // show the driver immediately, even if they haven't moved since
        const last = lastLocations.get(String(bookingId));
        if (last) socket.emit("driver-location", last);
    });

    socket.on("driver-location-update", (payload) => {
        const { bookingId, latitude, longitude } = payload || {};
        if (!mongoose.Types.ObjectId.isValid(bookingId)) return;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

        const location = { latitude, longitude };
        lastLocations.set(String(bookingId), location);

        // socket.to() sends to everyone in the room except the sender
        socket.to(`ride-${bookingId}`).emit("driver-location", location);
    });

    socket.on("chat-message", (payload) => {
        const { _id, bookingId, sender, text, timestamp } = payload || {};
        if (!mongoose.Types.ObjectId.isValid(bookingId)) return;
        if (!_id || !sender || !text || !timestamp) return;

        socket.to(`ride-${bookingId}`).emit("chat-message", {
            _id,
            bookingId,
            sender,
            text,
            timestamp,
        });
    });

    socket.on("disconnect", async () => {
        try {
            const userId = socket.data.userId;

            if (!userId) return;

            const remaining = await io
                .in(`user:${userId}`)
                .fetchSockets();

            if (remaining.length === 0) {
                await User.findByIdAndUpdate(userId, {
                    socketId: null,
                    isOnline: false,
                });

                console.log("User offline:", userId);
            } else {
                // Keep another active socket ID.
                await User.findByIdAndUpdate(userId, {
                    socketId: remaining[0].id,
                    isOnline: true,
                });
            }

        } catch (error) {
            console.error("Disconnect error:", error);
        }
    });
});

// Emit events to users
app.post("/emit", async (req, res) => {
    try {
        const secret = req.headers["x-socket-secret"];

        if (
            !process.env.SOCKET_EMIT_SECRET ||
            secret !== process.env.SOCKET_EMIT_SECRET
        ) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const { event, userId, data } = req.body;

        if (!event || !userId) {
            return res.status(400).json({
                success: false,
                message: "Missing event or userId",
            });
        }

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        const room = `user:${userId}`;
        const sockets = await io.in(room).fetchSockets();

        console.log("========== SOCKET EMIT ==========");
        console.log("Event:", event);
        console.log("User:", userId);
        console.log("Database Socket ID:", user.socketId);
        console.log("Online:", user.isOnline);
        console.log("Connected sockets:", sockets.length);

        if (sockets.length === 0) {
            return res.status(200).json({
                success: true,
                delivered: false,
                message: "User is offline",
            });
        }

        // Deliver to all tabs/devices
        io.to(room).emit(event, data);

        console.log("Event emitted successfully!");

        return res.status(200).json({
            success: true,
            delivered: true,
        });

    } catch (error) {
        console.error("Socket emit error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to emit event",
        });
    }
});

connectDb().then(() => {
    server.listen(port, () => {
        console.log(`Socket server running on port ${port}`);
    });
});
