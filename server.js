
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

require("dotenv").config();

const db = require("./db");
const app = express();

app.use(cors());
app.use(express.json());

const PORT = 5000;

if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from .env");
}

// Test backend
app.get("/", (req, res) => {
    res.send("LegalEase Backend is Running!");
});

// REGISTER
app.post("/api/register", async (req, res) => {
    const {
        full_name,
        email,
        password,
        role,
        license_number
    } = req.body;

    if (!full_name || !email || !password || !role) {
        return res.status(400).json({
            message: "Please fill in all required fields."
        });
    }

    if (!["user", "professional"].includes(role)) {
        return res.status(403).json({
            message: "This role cannot be registered publicly."
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: "Password must be at least 8 characters."
        });
    }

    if (role === "professional" && !license_number) {
        return res.status(400).json({
            message: "Professional license number is required."
        });
    }

    let transactionStarted = false;

    try {
        const connection = db.promise();

        await connection.beginTransaction();
        transactionStarted = true;

        const hashedPassword = await bcrypt.hash(password, 12);

        const [result] = await connection.execute(
            `INSERT INTO users
            (full_name, email, password, role)
            VALUES (?, ?, ?, ?)`,
            [full_name.trim(), email.trim().toLowerCase(), hashedPassword, role]
        );

        const userId = result.insertId;

        if (role === "professional") {
            await connection.execute(
                `INSERT INTO professionals
                (user_id, license_number, verification_status)
                VALUES (?, ?, 'pending')`,
                [userId, license_number.trim()]
            );
        }

        await connection.commit();

        const token = jwt.sign(
            {
                id: userId,
                email: email.trim().toLowerCase(),
                role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(201).json({
            message: "Registration successful!",
            token,
            user: {
                id: userId,
                full_name: full_name.trim(),
                email: email.trim().toLowerCase(),
                role
            }
        });

    } catch (error) {
        if (transactionStarted) {
            await db.promise().rollback();
        }

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This email or license number is already registered."
            });
        }

        console.error("Registration error:", error.message);

        res.status(500).json({
            message: "Registration failed. Please try again."
        });
    }
});

// LOGIN
app.post("/api/login", async (req, res) => {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
        return res.status(400).json({
            message: "Email, password and role are required."
        });
    }

    try {
        const [rows] = await db.promise().execute(
            "SELECT * FROM users WHERE email = ?",
            [email.trim().toLowerCase()]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = rows[0];

        const passwordMatches = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatches || user.role !== role) {
            return res.status(401).json({
                message: "Invalid email, password or role."
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful!",
            token,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Login failed. Please try again."
        });
    }
});

app.listen(PORT, () => {
    console.log(`LegalEase server running at http://localhost:${PORT}`);
});
