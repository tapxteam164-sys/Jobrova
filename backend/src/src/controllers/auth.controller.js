import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { adminConfigured } from "../middleware/requireAdmin.js";
import { verifyPassword } from "../utils/password.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const digest = (s) => crypto.createHash("sha256").update(String(s)).digest();

export async function login(req, res) {
  if (!adminConfigured()) return res.status(503).json({ error: "Admin is not set up on the server" });

  const { username = "", password = "" } = req.body || {};
  if (typeof username !== "string" || typeof password !== "string" || password.length > 200) {
    return res.status(400).json({ error: "Enter your username and password" });
  }

  // Both checks always run, so timing does not reveal which one was wrong
  const userOk = crypto.timingSafeEqual(digest(username), digest(process.env.ADMIN_USERNAME));
  const passOk = verifyPassword(password, process.env.ADMIN_PASSWORD_HASH);

  if (!userOk || !passOk) {
    await sleep(500);
    return res.status(401).json({ error: "Wrong username or password" });
  }

  const token = jwt.sign({ role: "admin" }, process.env.ADMIN_JWT_SECRET, { algorithm: "HS256", expiresIn: "12h" });
  res.set("Cache-Control", "no-store");
  res.json({ token, expiresInHours: 12 });
}
