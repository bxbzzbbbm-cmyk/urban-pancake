const express = require("express");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 5900;

// 🔐 Generate secret key (or replace with process.env.JWT_SECRET)
const JWT_SECRET = crypto.randomBytes(64).toString("hex");

console.log("🔐 GENERATED SECRET KEY:\n", JWT_SECRET);

// 🌍 VPN data
const vpnCountries = ["US", "UK", "DE", "FR", "IN", "SG"];

// memory sessions (demo only)
const vpnSessions = {};

/**
 * 🔐 Create JWT token
 */
app.post("/api/create-token", (req, res) => {
    const payload = {
        scope: "vpn",
        userId: Math.floor(Math.random() * 1000000),
        createdAt: Date.now()
    };

    const token = jwt.sign(payload, JWT_SECRET, {
        expiresIn: "1d"
    });

    res.json({
        success: true,
        token
    });
});

/**
 * 🔐 Auth middleware
 */
function auth(req, res, next) {
    const token = req.headers["authorization"];

    if (!token) {
        return res.status(401).json({ error: "token missing" });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        req.token = token;
        next();
    } catch (err) {
        return res.status(401).json({ error: "invalid token" });
    }
}

/**
 * 🌍 VPN connect
 */
app.post("/api/vpn/connect", auth, (req, res) => {
    const { country } = req.body;

    if (!vpnCountries.includes(country)) {
        return res.status(400).json({ error: "invalid country" });
    }

    vpnSessions[req.token] = {
        country,
        status: "connected",
        ip: `10.0.0.${Math.floor(Math.random() * 255)}`
    };

    res.json({
        success: true,
        message: "vpn connected",
        country
    });
});

/**
 * 🌍 VPN list countries
 */
app.get("/api/vpn/list", (req, res) => {
    res.json({
        countries: vpnCountries
    });
});

/**
 * 🔌 VPN disconnect
 */
app.post("/api/vpn/disconnect", auth, (req, res) => {
    if (!vpnSessions[req.token]) {
        return res.status(400).json({ error: "not connected" });
    }

    delete vpnSessions[req.token];

    res.json({
        success: true,
        message: "vpn disconnected"
    });
});

/**
 * 📡 VPN status
 */
app.get("/api/vpn/status", auth, (req, res) => {
    const session = vpnSessions[req.token];

    if (!session) {
        return res.json({
            status: "disconnected"
        });
    }

    res.json({
        status: session.status,
        country: session.country,
        ip: session.ip
    });
});

/**
 * 🌐 Get real IP
 */
app.get("/api/get-ip", (req, res) => {
    const ip =
        req.headers["x-forwarded-for"] ||
        req.socket.remoteAddress;

    res.json({
        ip
    });
});

/**
 * 🚀 Start server
 */
app.listen(PORT, "0.0.0.0", () => {
    console.log(`server running on http://127.0.0.1:${PORT}`);
});
