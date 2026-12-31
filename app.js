/* eslint-disable @typescript-eslint/no-require-imports */
"use strict";
const fs = require("node:fs");
const path = require("node:path");

try {
  const keyPath = path.join(process.cwd(), "firebase-service-account.json");
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON && fs.existsSync(keyPath)) {
    const raw = fs.readFileSync(keyPath, "utf8");
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify(JSON.parse(raw));
  }
} catch (err) {
  console.error("Failed to load firebase-service-account.json:", err && err.message ? err.message : err);
}

import("./.next/standalone/server.js").catch((err) => {
  console.error("Failed to start standalone server:", err);
  process.exit(1);
});
