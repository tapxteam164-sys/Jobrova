// Turns the short token from Meta's "Graph API Explorer" into a long-lived Page token.
// A Page token made from a long-lived user token does not expire.
const VERSION = process.env.SOCIAL_FACEBOOK_API_VERSION || "v26.0";

async function graph(path, params, fetchImpl) {
  const res = await fetchImpl(`https://graph.facebook.com/${VERSION}/${path}?${new URLSearchParams(params)}`, { signal: AbortSignal.timeout(20000) });
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.error) throw new Error(data?.error?.message || `Facebook error ${res.status}`);
  return data;
}

export async function pagesWithLongTokens({ appId, appSecret, userToken, fetchImpl = fetch }) {
  const long = await graph(
    "oauth/access_token",
    { grant_type: "fb_exchange_token", client_id: appId, client_secret: appSecret, fb_exchange_token: userToken },
    fetchImpl
  );
  const pages = await graph("me/accounts", { access_token: long.access_token, fields: "id,name,access_token", limit: "50" }, fetchImpl);
  return (pages.data ?? []).map((p) => ({ id: p.id, name: p.name, token: p.access_token }));
}
