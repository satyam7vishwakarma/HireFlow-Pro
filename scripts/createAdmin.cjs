require("dotenv").config();

const { Client } = require("pg");
const bcrypt = require("bcryptjs");
const { randomUUID } = require("node:crypto");

async function createAdmin() {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing");
  }

  if (!name || name.length < 2 || name.length > 80) {
    throw new Error("Enter a valid admin name");
  }

  if (
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Enter a valid admin email");
  }

  if (
    !password ||
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    throw new Error(
      "Password must contain at least 12 characters, uppercase, lowercase, number and special character"
    );
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 10000,
  });

  try {
    await client.connect();

    console.log("Database connected successfully");

    const existing = await client.query(
      'SELECT "id", "role" FROM public."User" WHERE "email" = $1',
      [email]
    );

    if (existing.rowCount > 0) {
      console.log("An account with this email already exists.");
      console.log("Existing role:", existing.rows[0].role);
      console.log("No changes were made.");
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const result = await client.query(
      `
      INSERT INTO public."User"
      (
        "id",
        "name",
        "email",
        "password",
        "role",
        "isActive",
        "createdAt",
        "updatedAt"
      )
      VALUES ($1, $2, $3, $4, 'ADMIN', true, NOW(), NOW())
      ON CONFLICT ("email") DO NOTHING
      RETURNING "id", "name", "email", "role", "isActive"
      `,
      [
        randomUUID(),
        name,
        email,
        hashedPassword,
      ]
    );

    if (result.rowCount === 0) {
      console.log("Account already exists. No changes made.");
      return;
    }

    console.log("\nAdmin created successfully!");
    console.table(result.rows);

  } finally {
    await client.end();
  }
}

createAdmin().catch((error) => {
  console.error("Admin creation failed:", error.message);
  process.exitCode = 1;
});