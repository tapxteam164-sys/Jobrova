import { facebookPageId, facebookToken } from "./config.js";

const VERSION = process.env.SOCIAL_FACEBOOK_API_VERSION || "v26.0";
const redact = (text, token) => (token ? String(text).split(token).join("***") : String(text));

// Publishes a picture with text on the Page
export async function postFacebookPhoto({ message, image, fetchImpl = fetch, pageId = facebookPageId(), token = facebookToken() }) {
  const form = new FormData();
  form.append("source", new Blob([image], { type: "image/png" }), "job.png");
  form.append("message", message);
  form.append("published", "true");
  form.append("access_token", token);

  let res;
  try {
    res = await fetchImpl(`https://graph.facebook.com/${VERSION}/${pageId}/photos`, { method: "POST", body: form, signal: AbortSignal.timeout(30000) });
  } catch (err) {
    throw new Error(redact(`Could not reach Facebook (${err.message})`, token));
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.error) throw new Error(redact(data?.error?.message || `Facebook error ${res.status}`, token));

  const id = data.post_id || data.id;
  return { externalId: String(id), url: `https://www.facebook.com/${id}` };
}

export async function facebookStatus({ fetchImpl = fetch, pageId = facebookPageId(), token = facebookToken() } = {}) {
  let res;
  try {
    res = await fetchImpl(`https://graph.facebook.com/${VERSION}/${pageId}?fields=name&access_token=${encodeURIComponent(token)}`, {
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    throw new Error(redact(`Could not reach Facebook (${err.message})`, token));
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.error) throw new Error(redact(data?.error?.message || `Facebook error ${res.status}`, token));
  return `Connected to the Page "${data.name}"`;
}
