import express from "express";
import cors from "cors";
import routes from "./routes/index.js";

const app = express();

// Behind a host like Render, set TRUST_PROXY=1 so visitor IPs are read correctly
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);

// When the site is live, set CORS_ORIGINS=https://yoursite.com,https://admin.yoursite.com
const origins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : undefined));
app.use(express.json({ limit: "100kb" }));

app.use("/api", routes);

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Bad JSON and other unexpected errors
app.use((err, req, res, next) => {
  if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "Bad JSON" });
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

export default app;
