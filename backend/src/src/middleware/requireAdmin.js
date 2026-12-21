import jwt from "jsonwebtoken";

export function adminConfigured() {
  return !!(
    process.env.ADMIN_USERNAME &&
    process.env.ADMIN_PASSWORD_HASH &&
    process.env.ADMIN_JWT_SECRET &&
    process.env.ADMIN_JWT_SECRET.length >= 32
  );
}

// Lets a request through only if it carries a valid admin login token
export function requireAdmin(req, res, next) {
  if (!adminConfigured()) return res.status(503).json({ error: "Admin is not set up on the server" });

  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Not logged in" });

  try {
    jwt.verify(token, process.env.ADMIN_JWT_SECRET, { algorithms: ["HS256"] });
    res.set("Cache-Control", "no-store");
    next();
  } catch {
    res.status(401).json({ error: "Session expired. Please log in again." });
  }
}
