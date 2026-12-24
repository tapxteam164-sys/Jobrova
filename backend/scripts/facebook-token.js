// Run:  node scripts/facebook-token.js
// It asks for your Meta app id, app secret and the short token from the Graph API Explorer,
// then prints the two lines to paste into backend/.env
import readline from "node:readline";
import { pagesWithLongTokens } from "../src/social/facebookToken.js";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((r) => rl.question(q, (a) => r(a.trim())));

try {
  console.log("\nFacebook Page token helper\n");
  const appId = await ask("App ID: ");
  const appSecret = await ask("App secret: ");
  const userToken = await ask("Short token from the Graph API Explorer: ");
  rl.close();

  const pages = await pagesWithLongTokens({ appId, appSecret, userToken });
  if (pages.length === 0) {
    console.log("\nNo Pages found. Make sure you picked your Page and allowed pages_show_list when you made the token.");
    process.exit(1);
  }
  for (const p of pages) {
    console.log(`\nPage: ${p.name}\n\nSOCIAL_FACEBOOK_PAGE_ID=${p.id}\nSOCIAL_FACEBOOK_PAGE_TOKEN=${p.token}`);
  }
  console.log("\nPaste the two lines for your Page into backend/.env, then type cls to clear this screen.");
} catch (err) {
  rl.close();
  console.log(`\nDid not work: ${err.message}`);
  process.exit(1);
}
