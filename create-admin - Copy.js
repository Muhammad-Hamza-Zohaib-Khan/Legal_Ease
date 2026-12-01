
require("dotenv").config();

const bcrypt = require("bcryptjs");
const db = require("./db");

async function createAdmin() {
    const fullName = "LegalEase Administrator";
    const email = "hamzazohaibkhan@gmail.com";
    const password = "admin@310!";

    try {
        const hashedPassword = await bcrypt.hash(password, 12);

        const [result] = await db.promise().execute(
            `INSERT INTO users (full_name, email, password, role)
             VALUES (?, ?, ?, 'admin')`,
            [fullName, email, hashedPassword]
        );

        console.log("Admin account created successfully!");
        console.log("Admin ID:", result.insertId);
        console.log("Email:", email);

    } catch (error) {
        console.error("Admin creation failed:", error.message);
    } finally {
        db.end();
    }
}

createAdmin();
