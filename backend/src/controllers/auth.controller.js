import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { adminExists, getJwtSecret, normalizeUsername } from "../utils/adminAuth.js";
import { hashPassword, verifyPassword } from "../utils/password.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Used when the username does not exist, so the answer takes the same time either way
const DUMMY_HASH = hashPassword("not-a-real-password");

export async function login(req, res) {
  try {
    const { username = "", password = "" } = req.body || {};
    if (typeof username !== "string" || typeof password !== "string" || password.length > 200) {
      return res.status(400).json({ error: "Enter your username and password" });
    }

    if (!(await adminExists())) {
      return res.status(503).json({ error: "No admin account yet. On the server run: node scripts/create-admin.js" });
    }

    const user = await prisma.adminUser.findUnique({ where: { username: normalizeUsername(username) } });
    const passOk = verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);

    if (!user || !passOk) {
      await sleep(500);
      return res.status(401).json({ error: "Wrong username or password" });
    }

    const secret = await getJwtSecret({ create: true });
    const token = jwt.sign({ role: "admin", uid: user.id }, secret, { algorithm: "HS256", expiresIn: "12h" });
    res.set("Cache-Control", "no-store");
    res.json({ token, expiresInHours: 12 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not log in" });
  }
}
