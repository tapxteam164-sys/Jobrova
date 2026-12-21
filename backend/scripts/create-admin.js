// Run:  node scripts/create-admin.js
// It asks for a username and a password and saves them in the database.
// Run it again any time to change the password.
import "dotenv/config";
import readline from "node:readline";
import prisma from "../src/config/prisma.js";
import { saveAdmin } from "../src/utils/adminAuth.js";

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

// Asks for a password and shows * while you type
function askHidden(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";

    const done = () => {
      stdin.setRawMode?.(false);
      stdin.pause();
      stdin.off("data", onData);
    };
    const onData = (chunk) => {
      for (const c of chunk) {
        if (c === "\r" || c === "\n") {
          done();
          process.stdout.write("\n");
          return resolve(value);
        }
        if (c === "\u0003") {
          done();
          process.exit(1);
        }
        if (c === "\u007f" || c === "\b") {
          if (value) {
            value = value.slice(0, -1);
            process.stdout.write("\b \b");
          }
          continue;
        }
        if (c >= " ") {
          value += c;
          process.stdout.write("*");
        }
      }
    };
    stdin.on("data", onData);
  });
}

console.log("\nCreate the admin login (only one admin is kept)\n");

try {
  const username = await ask("Username: ");
  const password = await askHidden("Password (at least 8 characters): ");
  const again = await askHidden("Type the password again: ");

  if (password !== again) {
    console.log("\nThe two passwords are not the same. Nothing was saved. Run it again.");
    process.exit(1);
  }

  const result = await saveAdmin(username, password);
  console.log(`\nDone. Admin "${result.username}" ${result.created ? "created" : "updated"}.`);
  console.log("You can now log in on the admin page with this username and password.");
  console.log("(You do not need to restart anything.)");
} catch (err) {
  console.log(`\nNot saved: ${err.message}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
