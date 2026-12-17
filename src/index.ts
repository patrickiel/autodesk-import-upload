// Private upload of test files for solidcraft-autodesk-import.
//
// A visitor passes Turnstile once to start an upload; the Worker answers with a signed session
// token, the browser sends the file in parts of PART_BYTES (under the 100 MB request limit) and
// completes it. Files land in a private R2 bucket; nothing here serves them back. The owner
// lists them with ADMIN_TOKEN (scripts/uploads.ts) and fetches them with wrangler.

import { PAGE, APP_JS, ICON } from "./page";

const PART_BYTES = 50 * 1024 * 1024;
const SESSION_SECONDS = 24 * 60 * 60;
const EXTENSIONS = [".zip", ".7z", ".f3d", ".f3z", ".ipt", ".iam", ".idw", ".dwg", ".ipj"];
const TURNSTILE_ACTION = "upload";
const UPLOAD_REPO = "patrickiel/autodesk-import-upload";
const PUBLIC_REPO = "https://github.com/patrickiel/solidcraft-autodesk-import";

type Session = { k: string; u: string; s: number; e: number };

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);
		try {
			if (request.method === "GET" && url.pathname === "/") {
				return html(PAGE.replace("{{SITEKEY}}", env.TURNSTILE_SITEKEY));
			}
			if (request.method === "GET" && url.pathname === "/app.js") {
				return new Response(APP_JS, {
					headers: { ...SECURITY_HEADERS, "content-type": "text/javascript; charset=utf-8" },
				});
			}
			if (request.method === "GET" && url.pathname === "/icon.svg") {
				return new Response(ICON, {
					headers: { ...SECURITY_HEADERS, "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" },
				});
			}
			if (request.method === "POST" && url.pathname === "/api/start") return await start(request, env, url);
			if (request.method === "PUT" && url.pathname === "/api/part") return await part(request, env, url);
			if (request.method === "POST" && url.pathname === "/api/complete") return await complete(request, env, ctx);
			if (request.method === "POST" && url.pathname === "/api/abort") return await abort(request, env);
			if (request.method === "GET" && url.pathname === "/admin/uploads") return await listUploads(request, env);
			return fail(404, "not found");
		} catch (err) {
			console.error(JSON.stringify({ event: "error", path: url.pathname, message: String(err) }));
			return fail(500, "The upload service failed. Please try again later.");
		}
	},
} satisfies ExportedHandler<Env>;

async function start(request: Request, env: Env, url: URL): Promise<Response> {
	const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
	if (!(await env.START_LIMIT.limit({ key: ip })).success) return fail(429, "Too many uploads started. Please wait a minute.");

	const body = await smallJson(request);
	if (!body) return fail(400, "bad request");
	const name = str(body.name, 200);
	const size = Number(body.size);
	const issue = str(body.issue, 8);
	const terms = body.terms === "fixture" ? "fixture" : "testing";
	const credit = str(body.credit, 100);
	const note = str(body.note, 500);
	if (body.rights !== true) return fail(400, "Please confirm that you may share the file.");
	if (!name || !EXTENSIONS.some((e) => name.toLowerCase().endsWith(e))) {
		return fail(400, `Only these files are taken: ${EXTENSIONS.join(" ")}. Put several files in one .zip.`);
	}
	if (!Number.isSafeInteger(size) || size <= 0) return fail(400, "bad size");
	if (size > Number(env.MAX_FILE_BYTES)) return fail(413, `The file is larger than ${gib(env.MAX_FILE_BYTES)}. Please say so in the issue.`);
	if (issue && !/^\d{1,6}$/.test(issue)) return fail(400, "The issue number is digits only.");

	if (!(await turnstileOk(str(body.turnstile, 2048), ip, url.hostname, env))) {
		return fail(403, "The bot check failed. Please reload the page and try again.");
	}
	if ((await storedBytes(env)) + size > Number(env.MAX_TOTAL_BYTES)) {
		console.warn(JSON.stringify({ event: "full", size }));
		return fail(507, "The upload store is full right now. Please say so in the issue.");
	}

	const id = hex(crypto.getRandomValues(new Uint8Array(8)));
	const safe = name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-120);
	const key = `${new Date().toISOString().slice(0, 10)}/${id}-${safe}`;
	const upload = await env.UPLOADS.createMultipartUpload(key, {
		httpMetadata: { contentType: "application/octet-stream", contentDisposition: "attachment" },
		customMetadata: { name, issue, terms, credit, note },
	});
	const token = await sign({ k: key, u: upload.uploadId, s: size, e: now() + SESSION_SECONDS }, env);
	console.log(JSON.stringify({ event: "start", key, size, issue }));
	return json({ token, partBytes: PART_BYTES, id });
}

async function part(request: Request, env: Env, url: URL): Promise<Response> {
	const session = await verify(request.headers.get("x-upload-token"), env);
	if (!session) return fail(403, "The upload session expired. Please start again.");
	const n = Number(url.searchParams.get("n"));
	const count = partCount(session.s);
	if (!Number.isInteger(n) || n < 1 || n > count) return fail(400, "bad part number");
	const expected = n < count ? PART_BYTES : session.s - PART_BYTES * (count - 1);
	if (Number(request.headers.get("content-length")) !== expected || !request.body) return fail(400, "bad part size");
	const uploaded = await env.UPLOADS.resumeMultipartUpload(session.k, session.u).uploadPart(n, request.body);
	return json({ partNumber: uploaded.partNumber, etag: uploaded.etag });
}

async function complete(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
	const body = await smallJson(request);
	const session = await verify(body && str(body.token, 4096), env);
	if (!body || !session) return fail(403, "The upload session expired. Please start again.");
	const count = partCount(session.s);
	const raw: unknown[] = Array.isArray(body.parts) ? body.parts : [];
	const parts: R2UploadedPart[] = raw.map((p, i) => {
		const o = (p ?? {}) as Record<string, unknown>;
		return { partNumber: i + 1, etag: str(o.etag, 200) };
	});
	if (parts.length !== count || parts.some((p, i) => !p.etag || (raw[i] as { partNumber?: unknown }).partNumber !== i + 1)) {
		return fail(400, "bad part list");
	}
	const object = await env.UPLOADS.resumeMultipartUpload(session.k, session.u).complete(parts);
	if (object.size !== session.s) {
		await env.UPLOADS.delete(session.k);
		return fail(400, "The file arrived incomplete. Please start again.");
	}
	console.log(JSON.stringify({ event: "complete", key: session.k, size: object.size }));
	ctx.waitUntil(notify(session.k, object.size, object.customMetadata ?? {}, env));
	return json({ ok: true });
}

async function abort(request: Request, env: Env): Promise<Response> {
	const body = await smallJson(request);
	const session = await verify(body && str(body.token, 4096), env);
	if (!session) return fail(403, "bad token");
	await env.UPLOADS.resumeMultipartUpload(session.k, session.u).abort();
	return json({ ok: true });
}

async function listUploads(request: Request, env: Env): Promise<Response> {
	const given = new TextEncoder().encode(request.headers.get("authorization") ?? "");
	const wanted = new TextEncoder().encode(`Bearer ${env.ADMIN_TOKEN}`);
	if (!env.ADMIN_TOKEN || given.byteLength !== wanted.byteLength || !crypto.subtle.timingSafeEqual(given, wanted)) {
		return fail(404, "not found");
	}
	const objects = [];
	let cursor: string | undefined;
	do {
		const page = await env.UPLOADS.list({ cursor, include: ["customMetadata"] });
		for (const o of page.objects) objects.push({ ...o.customMetadata, key: o.key, size: o.size, uploaded: o.uploaded });
		cursor = page.truncated ? page.cursor : undefined;
	} while (cursor);
	return json(objects);
}

// Starts the workflow `notify.yml` of this repo, which opens an issue for the owner. A failure is
// logged only: the file is stored either way.
async function notify(key: string, size: number, meta: Record<string, string>, env: Env): Promise<void> {
	if (!env.GITHUB_TOKEN) {
		console.error(JSON.stringify({ event: "notify-skipped", key, reason: "secret GITHUB_TOKEN is not set" }));
		return;
	}
	// The visitor's text goes in a <pre> block, HTML-escaped: no markdown, links or @mentions.
	const pre = (text: string) => `<pre>${text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</pre>`;
	const mb = (size / 1e6).toFixed(1);
	const issue = /^\d+$/.test(meta.issue ?? "") ? meta.issue : "";
	const body = [
		`**File** ${pre(meta.name ?? key)}`,
		`**Size** ${mb} MB`,
		`**Issue** ${issue ? `${PUBLIC_REPO}/issues/${issue}` : "none given"}`,
		`**Terms** ${meta.terms === "fixture" ? "testing, and public as a fixture" : "testing only"}`,
		meta.credit ? `**Credit** ${pre(meta.credit)}` : "",
		meta.note ? `**Note** ${pre(meta.note)}` : "",
		"**Fetch**",
		"```sh\n" + `pnpm uploads get ${key}` + "\n```",
		"Close this issue once the file is in the corpus and deleted here.",
	].filter(Boolean).join("\n\n");
	const title = `Upload: ${(meta.name ?? key).replace(/[\r\n]+/g, " ").slice(0, 120)} (${mb} MB)${issue ? `, issue #${issue}` : ""}`;
	try {
		const r = await fetch(`https://api.github.com/repos/${UPLOAD_REPO}/actions/workflows/notify.yml/dispatches`, {
			method: "POST",
			headers: {
				authorization: `Bearer ${env.GITHUB_TOKEN}`,
				accept: "application/vnd.github+json",
				"x-github-api-version": "2022-11-28",
				"user-agent": "autodesk-import-upload",
			},
			body: JSON.stringify({ ref: "main", inputs: { title, body } }),
		});
		if (!r.ok) console.error(JSON.stringify({ event: "notify-failed", key, status: r.status, text: (await r.text()).slice(0, 300) }));
	} catch (err) {
		console.error(JSON.stringify({ event: "notify-failed", key, message: String(err) }));
	}
}

async function turnstileOk(token: string, ip: string, hostname: string, env: Env): Promise<boolean> {
	if (!token || !env.TURNSTILE_SECRET) return false;
	try {
		const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			signal: AbortSignal.timeout(10_000),
			body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),
		});
		if (!r.ok) return false;
		const result = (await r.json()) as {
			success?: boolean;
			action?: string;
			hostname?: string;
			metadata?: { result_with_testing_key?: boolean };
		};
		if (result.success !== true) return false;
		// Cloudflare's always-pass test secret (.dev.vars) answers for example.com with no action:
		// taken for `wrangler dev` on localhost only.
		if (result.metadata?.result_with_testing_key) return hostname === "localhost" || hostname === "127.0.0.1";
		return result.action === TURNSTILE_ACTION && result.hostname === hostname;
	} catch {
		return false;
	}
}

async function storedBytes(env: Env): Promise<number> {
	let total = 0;
	let cursor: string | undefined;
	do {
		const page = await env.UPLOADS.list({ cursor });
		for (const o of page.objects) total += o.size;
		cursor = page.truncated ? page.cursor : undefined;
	} while (cursor);
	return total;
}

// Session tokens: base64url(JSON) "." base64url(HMAC-SHA256 with TOKEN_KEY).
async function hmacKey(env: Env): Promise<CryptoKey> {
	if (!env.TOKEN_KEY) throw new Error("TOKEN_KEY is not set");
	return crypto.subtle.importKey("raw", new TextEncoder().encode(env.TOKEN_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function sign(session: Session, env: Env): Promise<string> {
	const payload = b64url(new TextEncoder().encode(JSON.stringify(session)));
	const mac = await crypto.subtle.sign("HMAC", await hmacKey(env), new TextEncoder().encode(payload));
	return `${payload}.${b64url(new Uint8Array(mac))}`;
}

async function verify(token: string | null | undefined, env: Env): Promise<Session | null> {
	const [payload, mac] = (token ?? "").split(".");
	if (!payload || !mac) return null;
	try {
		const ok = await crypto.subtle.verify("HMAC", await hmacKey(env), unb64url(mac), new TextEncoder().encode(payload));
		if (!ok) return null;
		const session = JSON.parse(new TextDecoder().decode(unb64url(payload))) as Session;
		return session.e > now() ? session : null;
	} catch {
		return null;
	}
}

const SECURITY_HEADERS = {
	"x-content-type-options": "nosniff",
	"referrer-policy": "no-referrer",
	"cache-control": "no-store",
};

const CSP = [
	"default-src 'none'",
	"script-src 'self' https://challenges.cloudflare.com",
	"frame-src https://challenges.cloudflare.com",
	"connect-src 'self'",
	"img-src 'self'",
	"style-src 'unsafe-inline'",
	"form-action 'none'",
	"base-uri 'none'",
	"frame-ancestors 'none'",
].join("; ");

function html(body: string): Response {
	return new Response(body, {
		headers: { ...SECURITY_HEADERS, "content-type": "text/html; charset=utf-8", "content-security-policy": CSP },
	});
}

function json(value: unknown, status = 200): Response {
	return new Response(JSON.stringify(value), { status, headers: { ...SECURITY_HEADERS, "content-type": "application/json" } });
}

function fail(status: number, error: string): Response {
	return json({ error }, status);
}

async function smallJson(request: Request): Promise<Record<string, unknown> | null> {
	const length = Number(request.headers.get("content-length"));
	if (!length || length > 64 * 1024) return null;
	try {
		const value: unknown = await request.json();
		return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
	} catch {
		return null;
	}
}

function str(value: unknown, max: number): string {
	return typeof value === "string" ? value.trim().slice(0, max) : "";
}

const partCount = (size: number) => Math.ceil(size / PART_BYTES);
const now = () => Math.floor(Date.now() / 1000);
const gib = (bytes: string) => `${Number(bytes) / 1024 ** 3} GiB`;
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");

function b64url(bytes: Uint8Array): string {
	return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64url(text: string): Uint8Array {
	const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
	return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
