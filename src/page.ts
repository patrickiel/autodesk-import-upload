// The upload page and its script (served as /app.js so the CSP needs no inline script).

const REPO = "https://github.com/patrickiel/solidcraft-autodesk-import";

export const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Send a test file: SolidCraft Autodesk Import</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 40rem; margin: 2rem auto; padding: 0 1rem; color: #222; }
  label { display: block; margin: 1rem 0 0.25rem; font-weight: 600; }
  input[type=text], textarea { width: 100%; box-sizing: border-box; padding: 0.4rem; font: inherit; }
  .choice { font-weight: normal; margin: 0.25rem 0; }
  button { margin-top: 1rem; padding: 0.5rem 1.5rem; font: inherit; }
  progress { width: 100%; }
  #status { margin-top: 1rem; white-space: pre-wrap; }
  .small { font-size: 0.9rem; color: #555; }
  @media (prefers-color-scheme: dark) { body { background: #16181c; color: #ddd; } .small { color: #aaa; } }
</style>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
<script src="/app.js" defer></script>
</head>
<body>
<h1>Send a test file privately</h1>
<p>For <a href="${REPO}">SolidCraft Autodesk Import</a>. The file goes to a private store that only the
maintainer can read. Nothing on this page makes it public.</p>
<p class="small">Fusion <code>.f3d</code> <code>.f3z</code>, Inventor <code>.ipt</code> <code>.iam</code> <code>.idw</code> <code>.dwg</code>,
or a <code>.zip</code> / <code>.7z</code> with several files (an assembly with all its parts). Up to 2 GiB.
CAD files carry more than the shape (names, folder paths, author): check them first.
The <a href="${REPO}/blob/main/CONTRIBUTING.md#giving-test-files">terms</a> in short:</p>

<form id="form">
  <label for="file">File</label>
  <input id="file" type="file" required accept=".zip,.7z,.f3d,.f3z,.ipt,.iam,.idw,.dwg,.ipj">

  <label for="issue">GitHub issue number (if there is one)</label>
  <input id="issue" type="text" inputmode="numeric" pattern="[0-9]{0,6}" placeholder="16">

  <label>Use of the file</label>
  <label class="choice"><input type="radio" name="terms" value="testing" checked>
    Testing only: kept private, never published or passed on; it may appear in the project's reports by
    its file name and counts only.</label>
  <label class="choice"><input type="radio" name="terms" value="fixture">
    Also as a public test fixture in the repository, under its licence (MIT OR Apache-2.0).</label>

  <label for="credit">Name for credit (fixture only, optional)</label>
  <input id="credit" type="text" maxlength="100">

  <label for="note">Note (optional)</label>
  <textarea id="note" rows="3" maxlength="500" placeholder="e.g. the file name must not appear either"></textarea>

  <label class="choice"><input id="rights" type="checkbox" required>
    I made this file myself or I am allowed to share it.</label>

  <div class="cf-turnstile" data-sitekey="{{SITEKEY}}" data-action="upload"></div>
  <button id="send" type="submit">Send</button>
</form>
<progress id="progress" value="0" max="1" hidden></progress>
<div id="status" role="status"></div>
<p class="small">Files are deleted from this store after 90 days; by then the maintainer has moved them to
the project's private test collection.</p>
</body>
</html>`;

export const APP_JS = `"use strict";
const $ = (id) => document.getElementById(id);
const say = (text) => { $("status").textContent = text; };

async function call(method, path, body, headers) {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(path, { method, body, headers });
      const data = await r.json().catch(() => ({}));
      if (r.ok) return data;
      if (r.status < 500 || attempt >= 3) throw new Error(data.error || "Error " + r.status);
    } catch (err) {
      if (attempt >= 3 || !(err instanceof TypeError)) throw err;
    }
    await new Promise((ok) => setTimeout(ok, 2000 * attempt));
  }
}

$("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = $("file").files[0];
  const form = new FormData($("form"));
  const turnstile = form.get("cf-turnstile-response");
  if (!file) return say("Choose a file.");
  if (!turnstile) return say("Please wait for the bot check above the button.");
  $("send").disabled = true;
  let token;
  try {
    say("Starting…");
    const start = await call("POST", "/api/start", JSON.stringify({
      name: file.name, size: file.size, issue: $("issue").value, terms: form.get("terms"),
      credit: $("credit").value, note: $("note").value, rights: $("rights").checked, turnstile,
    }), { "content-type": "application/json" });
    token = start.token;
    const count = Math.ceil(file.size / start.partBytes);
    const parts = [];
    $("progress").hidden = false;
    for (let n = 1; n <= count; n++) {
      const chunk = file.slice((n - 1) * start.partBytes, Math.min(n * start.partBytes, file.size));
      say("Sending part " + n + " of " + count + "…");
      parts.push(await call("PUT", "/api/part?n=" + n, chunk, { "x-upload-token": token }));
      $("progress").value = n / count;
    }
    await call("POST", "/api/complete", JSON.stringify({ token, parts }), { "content-type": "application/json" });
    say("Received, thank you. Receipt: " + start.id + "\\nPlease mention this receipt in the GitHub issue"
      + " (or open one), so the file can be matched to it.");
    $("form").hidden = true;
  } catch (err) {
    say("The upload failed: " + err.message);
    if (token) fetch("/api/abort", { method: "POST", body: JSON.stringify({ token }),
      headers: { "content-type": "application/json" } }).catch(() => {});
    if (window.turnstile) window.turnstile.reset();
    $("send").disabled = false;
  }
});
`;
