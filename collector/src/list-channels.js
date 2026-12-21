import "dotenv/config";
import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions/index.js";

const client = new TelegramClient(
  new StringSession(process.env.TG_SESSION),
  Number(process.env.TG_API_ID),
  process.env.TG_API_HASH,
  { connectionRetries: 5 }
);

await client.connect();

const dialogs = await client.getDialogs({ limit: 200 });

for (const d of dialogs) {
  if (!d.isChannel) continue;
  console.log(
    `${d.title} | username: ${d.entity.username ?? "(none, private)"} | id: ${d.id}`
  );
}

await client.disconnect();
process.exit(0);