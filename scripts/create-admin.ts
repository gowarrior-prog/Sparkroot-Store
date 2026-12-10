import "dotenv/config";
import readline from "node:readline";
import argon2 from "argon2";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

function createPrismaClient() {
  const connectionString =
    process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL or DIRECT_URL must be set in environment.");
  }
  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  return { prisma: new PrismaClient({ adapter }), pool };
}

function askQuestion(rl: readline.Interface, query: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(query, (answer) => resolve(answer.trim()));
  });
}

function askHidden(query: string): Promise<string> {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY) {
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      rl.question(query, (answer) => {
        rl.close();
        resolve(answer);
      });
      return;
    }

    process.stdout.write(query);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let value = "";
    const onData = (char: string) => {
      if (char === "\n" || char === "\r" || char === "\u0004") {
        stdin.setRawMode(Boolean(wasRaw));
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(value);
      } else if (char === "\u0003") {
        stdin.setRawMode(Boolean(wasRaw));
        process.stdout.write("\nAborted.\n");
        process.exit(1);
      } else if (char === "\u007f" || char === "\b") {
        if (value.length > 0) {
          value = value.slice(0, -1);
          process.stdout.write("\b \b");
        }
      } else {
        value += char;
        process.stdout.write("*");
      }
    };

    stdin.on("data", onData);
  });
}

async function main() {
  const { prisma, pool } = createPrismaClient();
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const existingAdmin = await prisma.user.findFirst({
      where: { role: "ADMIN" },
      select: { id: true, email: true },
    });

    if (existingAdmin) {
      console.log(
        `An ADMIN account already exists (${existingAdmin.email}). Setup is locked.`
      );
      return;
    }

    const name =
      (await askQuestion(rl, "Admin display name (default: Admin): ")) ||
      "Admin";
    const emailRaw = await askQuestion(rl, "Admin email: ");
    const email = emailRaw.toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.error("Invalid email address.");
      process.exitCode = 1;
      return;
    }

    const phone =
      (await askQuestion(rl, "Admin phone (default: 03000000000): ")) ||
      "03000000000";

    rl.close();

    const password = await askHidden("Admin password (min 8 chars): ");
    if (password.length < 8) {
      console.error("Password must be at least 8 characters.");
      process.exitCode = 1;
      return;
    }

    const confirm = await askHidden("Confirm admin password: ");
    if (password !== confirm) {
      console.error("Passwords do not match.");
      process.exitCode = 1;
      return;
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });

    const existingByEmail = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingByEmail) {
      await prisma.user.update({
        where: { id: existingByEmail.id },
        data: { name, phone, passwordHash, role: "ADMIN" },
      });
    } else {
      await prisma.user.create({
        data: {
          name,
          email,
          phone,
          passwordHash,
          role: "ADMIN",
        },
      });
    }

    console.log(`Admin account created successfully for ${email}.`);
  } finally {
    rl.close();
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Failed to create admin:", err);
  process.exit(1);
});
