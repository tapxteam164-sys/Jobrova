import "dotenv/config";
import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions/index.js";
import input from "input";

const client = new TelegramClient(
  new StringSession(""),
  Number(process.env.TG_API_ID),
  process.env.TG_API_HASH,
  { connectionRetries: 5 }
);

await client.start({
  phoneNumber: async () => await input.text("Phone number (+234...): "),
  password: async () => await input.text("2FA password (press Enter if none): "),
  phoneCode: async () => await input.text("Code Telegram sent you: "),
  onError: (err) => console.log(err),
});

console.log("\nYour session string:\n");
console.log(client.session.save());

await client.disconnect();
process.exit(0);