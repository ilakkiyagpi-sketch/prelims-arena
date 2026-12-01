// Copies the web app (repo root) into android-app/www so Capacitor can bundle it in the APK.
// Run by `npm run sync` and by the Android build workflow. Nothing here changes the web app itself.
import { cpSync, rmSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const www = join(here, "..", "www");

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
// Everything the page loads. The service worker is left out: the APK already holds every file offline.
for (const f of ["index.html", "app.js", "more.js", "app.css", "manifest.webmanifest"]) cpSync(join(root, f), join(www, f));
for (const d of ["data", "notes", "icons"]) if (existsSync(join(root, d))) cpSync(join(root, d), join(www, d), { recursive: true });
// Build number, read by the app's update check
writeFileSync(join(www, "native-build.json"), JSON.stringify({ build: Number(process.env.RUN_NUMBER || 0) }));
console.log("www ready");
