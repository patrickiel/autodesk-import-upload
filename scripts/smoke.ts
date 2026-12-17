// End-to-end check against `wrangler dev` (Turnstile's always-pass test keys in .dev.vars):
// uploads a random file of 2.5 parts and checks the refusals.
//   node scripts/smoke.ts [BASE]   (default http://localhost:8787)
import { randomBytes } from "node:crypto";

const BASE = process.argv[2] ?? "http://localhost:8787";
const ok = (cond: unknown, what: string) => {
	if (!cond) throw new Error(`FAIL: ${what}`);
	console.log(`ok: ${what}`);
};
const post = (path: string, body: unknown) =>
	fetch(BASE + path, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });
const meta = { issue: "16", terms: "testing", rights: true, turnstile: "XXXX.DUMMY.TOKEN.XXXX" };

ok((await post("/api/start", { ...meta, name: "x.exe", size: 10 })).status === 400, "refuses an .exe");
ok((await post("/api/start", { ...meta, name: "x.f3d", size: 10, rights: false })).status === 400, "needs the rights box");
ok((await post("/api/start", { ...meta, name: "x.f3d", size: 3 * 2 ** 31 })).status === 413, "refuses a file over the limit");
ok((await (await fetch(BASE + "/admin/uploads")).status) === 404, "admin list hidden without token");

const file = randomBytes(125 * 2 ** 20);
const start = await post("/api/start", { ...meta, name: "smoke test.f3z", size: file.length });
const s = (await start.json()) as { token: string; partBytes: number; id: string };
ok(start.ok && s.token, "starts an upload");

const forged = s.token.slice(0, -2) + (s.token.endsWith("AA") ? "BB" : "AA");
ok((await fetch(`${BASE}/api/part?n=1`, { method: "PUT", body: file.subarray(0, s.partBytes), headers: { "x-upload-token": forged } })).status === 403, "refuses a forged token");
ok((await fetch(`${BASE}/api/part?n=1`, { method: "PUT", body: file.subarray(0, 10), headers: { "x-upload-token": s.token } })).status === 400, "refuses a part of the wrong size");

const parts = [];
for (let n = 1; n <= Math.ceil(file.length / s.partBytes); n++) {
	const r = await fetch(`${BASE}/api/part?n=${n}`, { method: "PUT", body: file.subarray((n - 1) * s.partBytes, n * s.partBytes), headers: { "x-upload-token": s.token } });
	ok(r.ok, `part ${n}`);
	parts.push(await r.json());
}
ok((await post("/api/complete", { token: s.token, parts })).ok, "completes the upload");

const list = await fetch(BASE + "/admin/uploads", { headers: { authorization: `Bearer ${process.env.ADMIN_TOKEN ?? "local-admin"}` } });
const rows = (await list.json()) as { key: string; size: number; issue: string }[];
const row = rows.find((o) => o.key.includes(s.id));
ok(row && row.size === file.length && row.issue === "16", "the file is stored whole, with its metadata");
