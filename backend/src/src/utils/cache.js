import redis from "../config/redis.js";

const log = (...args) => process.env.CACHE_LOG === "true" && console.log("[cache]", ...args);

// ---------------------------------------------------------------------------
// The "jobs version" is a number. Every cached answer has it in its key, so
// when the number goes up (new jobs collected, jobs deleted) every old cached
// answer is ignored at once and the next visitor gets fresh data.
// It lives in memory (fast) and is also saved in Redis (survives restarts).
// ---------------------------------------------------------------------------
let version = 0;
let lastSync = 0;
const SYNC_EVERY_MS = 15000;

// Reads the number from Redis now and then, in case another program changed it
export async function refreshVersion() {
  if (!redis || Date.now() - lastSync < SYNC_EVERY_MS) return version;
  lastSync = Date.now();
  try {
    const fromRedis = Number(await redis.get("jobs:version")) || 0;
    if (fromRedis > version) version = fromRedis;
  } catch (err) {
    console.error("cache version read failed:", err.message);
  }
  return version;
}

export function currentVersion() {
  return version;
}

// Call this after jobs are added or deleted. The site shows the change at once.
export async function bumpVersion() {
  version += 1;
  lastSync = Date.now();
  if (redis) {
    try {
      const v = await redis.incr("jobs:version");
      if (v > version) version = v;
    } catch (err) {
      console.error("cache version write failed:", err.message);
    }
  }
  log("version is now", version);
  return version;
}

// Returns the saved answer if there is one. Otherwise runs `loader`
// (the database query), saves the result for `ttlSeconds`, and returns it.
// If Redis is missing or down, it just uses the database.
export async function cached(key, ttlSeconds, loader) {
  if (!redis) return loader();

  await refreshVersion();
  const fullKey = `${key}:v${version}`;

  try {
    const hit = await redis.get(fullKey);
    if (hit !== null) {
      log("HIT ", fullKey);
      return JSON.parse(hit);
    }
  } catch (err) {
    console.error("cache read failed:", err.message);
  }

  log("MISS", fullKey);
  const data = await loader();

  try {
    await redis.set(fullKey, JSON.stringify(data), "EX", ttlSeconds);
  } catch (err) {
    console.error("cache write failed:", err.message);
  }
  return data;
}
