import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { getJwtSecret } from "../utils/adminAuth.js";

// Lets a request through only if it carries a valid admin login token
export async function requireAdmin(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Not logged in" });

    const secret = await getJwtSecret();
    if (!secret) return res.status(401).json({ error: "Please log in again." });

    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    const user = await prisma.adminUser.findUnique({ where: { id: payload.uid }, select: { id: true } });
    if (!user) return res.status(401).json({ error: "Please log in again." });

    res.set("Cache-Control", "no-store");
    next();
  } catch {
    res.status(401).json({ error: "Session expired. Please log in again." });
  }
}
