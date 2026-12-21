// Run:  npm run admin:hash
// It asks for the password you want, then prints two lines for backend/.env
import crypto from "node:crypto";
import readline from "node:readline";
import { hashPassword } from "../src/utils/password.js";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

rl.question("Type the admin password you want (at least 10 characters): ", (pw) => {
  rl.close();
  if (pw.length < 10) {
    console.log("\nToo short. Use at least 10 characters and run it again.");
    process.exit(1);
  }
  console.log("\nCopy these two lines into backend/.env:\n");
  console.log(`ADMIN_PASSWORD_HASH=${hashPassword(pw)}`);
  console.log(`ADMIN_JWT_SECRET=${crypto.randomBytes(48).toString("hex")}`);
  console.log("\nThen clear this screen (type: cls) so the password is not left visible.");
});
