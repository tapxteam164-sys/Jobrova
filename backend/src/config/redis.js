import Redis from "ioredis";

let redis = null;

if (process.env.REDIS_URL) {
  try {
    redis = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false, // if Redis is down, fail fast instead of waiting
      connectTimeout: 5000,
    });
    redis.on("connect", () => console.log("Redis connected"));
    redis.on("error", (err) => console.error("Redis error:", err.message));
  } catch (err) {
    console.error("REDIS_URL is invalid, running without cache:", err.message);
    redis = null;
  }
}

export default redis;