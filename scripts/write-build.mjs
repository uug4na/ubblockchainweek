// Runs before `next build` (npm prebuild): stamps this build so open apps can tell a newer one is live
// (owner, 1 Dec: phones kept old app code open and still asked for location on poster scans after the fix shipped).
// public/build.json is served next to the pages; next.config.ts bakes the same id into the bundle.
import fs from "node:fs";
const id = (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 12) || `local-${Date.now()}`;
fs.writeFileSync(new URL("../public/build.json", import.meta.url), JSON.stringify({ id }) + "\n");
console.log("build id", id);
