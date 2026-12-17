// The owner's side: list what arrived, fetch one file, delete one.
//   node scripts/uploads.ts list              (needs ADMIN_TOKEN in the environment)
//   node scripts/uploads.ts get KEY [DIR]     (wrangler login; default DIR downloads/)
//   node scripts/uploads.ts delete KEY
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { basename, join } from "node:path";

const BASE = process.env.UPLOAD_BASE ?? "https://autodesk-import-upload.oapp.workers.dev";
const BUCKET = "autodesk-import-uploads";
const [command, key, dir = "downloads"] = process.argv.slice(2);

const wrangler = (...args: string[]) => execFileSync("npx", ["wrangler", ...args], { stdio: "inherit" });

if (command === "list") {
	if (!process.env.ADMIN_TOKEN) throw new Error("Set ADMIN_TOKEN.");
	const r = await fetch(`${BASE}/admin/uploads`, { headers: { authorization: `Bearer ${process.env.ADMIN_TOKEN}` } });
	if (!r.ok) throw new Error(`list: ${r.status}`);
	const rows = (await r.json()) as Record<string, string | number>[];
	for (const o of rows) {
		const mib = (Number(o.size) / 2 ** 20).toFixed(1);
		console.log(`${o.key}  ${mib} MiB  issue ${o.issue || "-"}  ${o.terms}${o.credit ? `  credit: ${o.credit}` : ""}${o.note ? `\n    note: ${o.note}` : ""}`);
	}
	if (!rows.length) console.log("No uploads.");
} else if (command === "get" && key) {
	mkdirSync(dir, { recursive: true });
	wrangler("r2", "object", "get", `${BUCKET}/${key}`, "--remote", "--file", join(dir, basename(key)));
} else if (command === "delete" && key) {
	wrangler("r2", "object", "delete", `${BUCKET}/${key}`, "--remote");
} else {
	console.error("usage: node scripts/uploads.ts list | get KEY [DIR] | delete KEY");
	process.exit(2);
}
