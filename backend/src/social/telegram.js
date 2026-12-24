import { telegramChannel, telegramToken } from "./config.js";

const redact = (text, token) => (token ? String(text).split(token).join("***") : String(text));

async function call(method, payload, { token = telegramToken(), fetchImpl = fetch } = {}) {
  let res;
  try {
    res = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });
  } catch (err) {
    throw new Error(redact(`Could not reach Telegram (${err.message})`, token));
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) throw new Error(redact(data?.description || `Telegram error ${res.status}`, token));
  return data.result;
}

// Posts text, with an optional button that opens a web link
export async function sendTelegram({ text, buttonText, buttonUrl, fetchImpl, chat = telegramChannel(), token = telegramToken() }) {
  const body = { chat_id: chat, text, disable_web_page_preview: true };
  if (buttonText && buttonUrl) body.reply_markup = { inline_keyboard: [[{ text: buttonText, url: buttonUrl }]] };

  const result = await call("sendMessage", body, { token, fetchImpl });
  const username = chat.startsWith("@") ? chat.slice(1) : null;
  return { externalId: String(result.message_id), url: username ? `https://t.me/${username}/${result.message_id}` : null };
}

// Checks that the bot exists and may post in the channel
export async function telegramStatus({ fetchImpl, chat = telegramChannel(), token = telegramToken() } = {}) {
  const me = await call("getMe", {}, { token, fetchImpl });
  const member = await call("getChatMember", { chat_id: chat, user_id: me.id }, { token, fetchImpl });
  if (member.status !== "administrator" && member.status !== "creator") {
    throw new Error(`The bot @${me.username} is in the channel but is not an admin`);
  }
  if (member.status === "administrator" && member.can_post_messages === false) {
    throw new Error(`The bot @${me.username} is an admin but may not post messages`);
  }
  return `Bot @${me.username} can post in ${chat}`;
}
