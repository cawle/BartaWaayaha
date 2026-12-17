#!/usr/bin/env node
import readline from "node:readline";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { argon2idAsync } from "@noble/hashes/argon2.js";

const AUTHORIZED_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "abdicaziizkhalid@gmail.com").toLowerCase();

function promptLine(question, silent = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    if (silent && process.stdin.isTTY) {
      rl._writeToOutput = function writeMasked(str) {
        if (str.includes(question)) {
          process.stdout.write(question);
        }
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (silent) process.stdout.write("\n");
      resolve(answer.trim());
    });
  });
}

function toBase64(bytes) {
  return Buffer.from(bytes).toString("base64");
}

async function computeArgon2Hash(password) {
  const salt = crypto.randomBytes(16);
  const derived = await argon2idAsync(password, salt, {
    t: 2,
    m: 16384,
    p: 1,
    dkLen: 32,
  });
  return `$argon2id$v=19$m=16384,t=2,p=1$${toBase64(salt)}$${toBase64(derived)}`;
}

async function main() {
  const isRemote = process.argv.includes("--remote");
  const fromEnv = process.argv.includes("--from-env");

  console.log(`\nBartaWaayaha — Single Administrator Provisioning (${isRemote ? "REMOTE" : "LOCAL"} D1)`);
  console.log(`Authorized email: ${AUTHORIZED_ADMIN_EMAIL}\n`);

  let name = process.env.ADMIN_NAME || "Abdicaziiz Khalid";
  let phcHash = process.env.ADMIN_PASSWORD_HASH || "";

  if (fromEnv) {
    if (!phcHash) {
      const plain = process.env.ADMIN_PASSWORD || "";
      if (!plain) {
        console.error("Set ADMIN_PASSWORD_HASH or ADMIN_PASSWORD in the environment when using --from-env.");
        process.exit(1);
      }
      phcHash = await computeArgon2Hash(plain);
    }
  } else {
    name = (await promptLine("Administrator Name [Abdicaziiz Khalid]: ")) || "Abdicaziiz Khalid";
    const password = await promptLine("Enter administrator password (min 12 chars, upper/lower/digit): ", true);
    const confirm = await promptLine("Confirm administrator password: ", true);

    if (password !== confirm) {
      console.error("Passwords do not match.");
      process.exit(1);
    }
    if (
      password.length < 12 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      console.error("Password must be at least 12 characters with uppercase, lowercase, and a number.");
      process.exit(1);
    }
    phcHash = await computeArgon2Hash(password);
  }

  const id = crypto.randomUUID();
  const now = Date.now();
  const safeName = name.replace(/'/g, "''");
  const safeEmail = AUTHORIZED_ADMIN_EMAIL.replace(/'/g, "''");
  const safeHash = phcHash.replace(/'/g, "''");

  const sql = [
    `DELETE FROM admins WHERE LOWER(email) != '${safeEmail}';`,
    `INSERT INTO admins (id, email, name, password_hash, role, is_active, failed_login_attempts, created_at, updated_at) VALUES ('${id}', '${safeEmail}', '${safeName}', '${safeHash}', 'super_admin', 1, 0, ${now}, ${now}) ON CONFLICT(email) DO UPDATE SET name = excluded.name, password_hash = excluded.password_hash, role = 'super_admin', is_active = 1, failed_login_attempts = 0, locked_until = NULL, updated_at = ${now};`,
  ].join("\n");

  const tmpFile = path.join(process.cwd(), ".wrangler-admin-setup.tmp.sql");
  fs.writeFileSync(tmpFile, sql, "utf8");
  try {
    const args = [
      "wrangler",
      "d1",
      "execute",
      "DB",
      isRemote ? "--remote" : "--local",
      "--file",
      tmpFile,
    ];
    execFileSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }

  console.log(`\nDone. Authorized Super Admin (${AUTHORIZED_ADMIN_EMAIL}) is provisioned.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
