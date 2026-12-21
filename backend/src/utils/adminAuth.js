import crypto from "node:crypto";
import prisma from "../config/prisma.js";
import { hashPassword } from "./password.js";

const SECRET_KEY = "jwt_secret";

// "Tech Pro" and "tech pro" are the same username
export const normalizeUsername = (name) => String(name || "").trim().toLowerCase();

export async function adminExists() {
  return (await prisma.adminUser.count()) > 0;
}

// The key that signs admin logins. Made automatically the first time it is needed.
export async function getJwtSecret({ create = false } = {}) {
  let row = await prisma.appSetting.findUnique({ where: { key: SECRET_KEY } });
  if (!row && create) {
    try {
      row = await prisma.appSetting.create({ data: { key: SECRET_KEY, value: crypto.randomBytes(48).toString("hex") } });
    } catch {
      row = await prisma.appSetting.findUnique({ where: { key: SECRET_KEY } }); // someone else made it first
    }
  }
  return row?.value ?? null;
}

// Creates the admin, or changes the password if the username already exists.
// Only ONE admin is kept, and every old login is ended.
export async function saveAdmin(username, password) {
  const name = normalizeUsername(username);
  if (name.length < 3) throw new Error("The username must have at least 3 characters.");
  if (String(password).length < 8) throw new Error("The password must have at least 8 characters.");

  const passwordHash = hashPassword(String(password));
  const existing = await prisma.adminUser.findUnique({ where: { username: name } });
  const user = existing
    ? await prisma.adminUser.update({ where: { username: name }, data: { passwordHash } })
    : await prisma.adminUser.create({ data: { username: name, passwordHash } });

  await prisma.adminUser.deleteMany({ where: { id: { not: user.id } } });
  await prisma.appSetting.deleteMany({ where: { key: SECRET_KEY } }); // old logins stop working
  return { username: name, created: !existing };
}
