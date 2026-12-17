// The upload page, its script (served as /app.js so the CSP needs no inline script) and the logo.

const REPO = "https://github.com/patrickiel/solidcraft-autodesk-import";

export const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g4f95ff2f6fe6" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f95ff"/><stop offset="1" stop-color="#2f6fe6"/></linearGradient><linearGradient id="g1c4cae143a8a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c4cae"/><stop offset="1" stop-color="#143a8a"/></linearGradient><linearGradient id="g2a66d81d4fb4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a66d8"/><stop offset="1" stop-color="#1d4fb4"/></linearGradient></defs><path d="M180.3 325.6L235.6 293.7L221.2 334.2L165.9 366.2Z" fill="url(#g1c4cae143a8a)" fill-rule="evenodd" stroke="#0b1f4a" stroke-width="5.7" stroke-linejoin="round" /><path d="M200.2 71.9L255.4 40L311.8 72.6L256.6 104.5Z" fill="url(#g4f95ff2f6fe6)" fill-rule="evenodd" stroke="#0b1f4a" stroke-width="5.7" stroke-linejoin="round" /><path d="M228.4 190.6L283.6 158.7L250 253.2L194.7 285.1Z" fill="url(#g1c4cae143a8a)" fill-rule="evenodd" stroke="#0b1f4a" stroke-width="5.7" stroke-linejoin="round" /><path d="M194.7 285.1L250 253.2L317.3 292L262 323.9Z" fill="url(#g4f95ff2f6fe6)" fill-rule="evenodd" stroke="#0b1f4a" stroke-width="5.7" stroke-linejoin="round" /><path d="M256.6 104.5L311.8 72.6L404.5 440.1L349.2 472Z" fill="url(#g1c4cae143a8a)" fill-rule="evenodd" stroke="#0b1f4a" stroke-width="5.7" stroke-linejoin="round" /><path d="M107.5 332.4L165.9 366.2L180.3 325.6L276.4 381.1L290.8 438.3L349.2 472L256.6 104.5L200.2 71.9ZM194.7 285.1L228.4 190.6L262 323.9Z" fill="url(#g2a66d81d4fb4)" fill-rule="evenodd" stroke="#0b1f4a" stroke-width="5.7" stroke-linejoin="round" /></svg>`;

export const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<title>Send a file privately · Autodesk Import for SolidCraft</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>
  :root {
    --bg: #f5f7fb; --card: #ffffff; --text: #0b1f4a; --muted: #5b6678; --line: #d8dee9;
    --accent: #2f6fe6; --accent-2: #4f95ff; --accent-text: #ffffff; --soft: #eaf1ff;
    --ok: #1a7f4b; --bad: #c0392b;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #0f1117; --card: #171a22; --text: #e8edf5; --muted: #9aa4b2; --line: #2a3040;
      --accent: #4f95ff; --accent-2: #2f6fe6; --accent-text: #0b1f4a; --soft: #16233f;
      --ok: #4cc38a; --bad: #ff7b6b;
    }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 68rem; margin: 0 auto; padding: 3rem 1.5rem; display: grid; grid-template-columns: 21rem 1fr;
    gap: 3rem; align-items: start; }
  aside { position: sticky; top: 3rem; }
  aside h2 { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); margin: 1.75rem 0 0.6rem; }
  aside ol { margin: 0; padding-left: 1.2rem; }
  aside li { margin-bottom: 0.35rem; }
  aside ul { margin: 0; padding-left: 1.2rem; color: var(--muted); font-size: 0.925rem; }
  aside ul li { margin-bottom: 0.4rem; }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
  @media (max-width: 880px) {
    main { grid-template-columns: 1fr; gap: 1.5rem; padding: 1.5rem 1rem 2.5rem; max-width: 38rem; }
    aside { position: static; }
    aside .more { display: none; }
  }
  @media (max-width: 520px) { .row { grid-template-columns: 1fr; } .card { padding: 1.1rem; } }
  header { display: flex; align-items: center; gap: 0.9rem; margin-bottom: 1.25rem; }
  header img { width: 3rem; height: 3rem; }
  h1 { font-size: 1.5rem; margin: 0; line-height: 1.2; }
  header p { margin: 0.1rem 0 0; color: var(--muted); font-size: 0.95rem; }
  a { color: var(--accent); }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 2rem;
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.04), 0 8px 24px rgb(11 31 74 / 0.06); }
  .lead { margin: 0 0 1.25rem; }
  .field { margin-bottom: 1.25rem; }
  .label { display: block; font-weight: 600; margin-bottom: 0.4rem; }
  .hint { color: var(--muted); font-size: 0.875rem; margin: 0.35rem 0 0; }
  input[type=text], textarea {
    width: 100%; padding: 0.55rem 0.7rem; font: inherit; color: inherit; background: var(--bg);
    border: 1px solid var(--line); border-radius: 8px;
  }
  input[type=text]:focus, textarea:focus { outline: 2px solid var(--accent); outline-offset: -1px; border-color: transparent; }
  .drop {
    display: block; text-align: center; padding: 2.25rem 1rem; border: 2px dashed var(--line); border-radius: 10px;
    cursor: pointer; background: var(--bg); transition: border-color .15s, background .15s;
  }
  .drop:hover, .drop.over { border-color: var(--accent); background: var(--soft); }
  .drop input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .drop strong { color: var(--accent); }
  .drop .chosen { display: block; margin-top: 0.3rem; font-weight: 600; word-break: break-all; }
  .option { display: flex; gap: 0.7rem; align-items: flex-start; padding: 0.75rem 0.9rem; border: 1px solid var(--line);
    border-radius: 10px; margin-bottom: 0.5rem; cursor: pointer; }
  .option:has(input:checked) { border-color: var(--accent); background: var(--soft); }
  .option input { margin-top: 0.3rem; accent-color: var(--accent); }
  .option span { display: block; color: var(--muted); font-size: 0.875rem; }
  .option b { color: var(--text); font-weight: 600; }
  .check { display: flex; gap: 0.6rem; align-items: flex-start; cursor: pointer; }
  .check input { margin-top: 0.3rem; accent-color: var(--accent); }
  .notice { background: var(--soft); border-radius: 8px; padding: 0.7rem 0.9rem; font-size: 0.875rem; margin-bottom: 1.25rem; }
  .send { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; margin-top: 1rem; }
  button {
    font: inherit; font-weight: 600; padding: 0.65rem 1.8rem; border: 0; border-radius: 8px; cursor: pointer;
    color: var(--accent-text); background: linear-gradient(135deg, var(--accent-2), var(--accent));
  }
  button:disabled { opacity: 0.45; cursor: not-allowed; }
  .cf-turnstile { min-height: 65px; }
  progress { width: 100%; height: 0.6rem; margin-top: 1rem; accent-color: var(--accent); }
  #status { margin: 0.75rem 0 0; min-height: 1.5em; }
  #status.bad { color: var(--bad); }
  .done { text-align: center; padding: 1rem 0; }
  .done h2 { color: var(--ok); margin: 0 0 0.5rem; font-size: 1.3rem; }
  .receipt { display: inline-block; font: 600 1.15rem ui-monospace, monospace; padding: 0.4rem 0.9rem; margin: 0.5rem 0;
    border-radius: 8px; background: var(--soft); user-select: all; }
  .more-narrow { display: none; }
  @media (max-width: 880px) { .more-narrow { display: block; } }
  [hidden] { display: none !important; }
</style>
<!-- Both deferred, so they run in this order: app.js defines onHuman before Turnstile renders and looks it up. -->
<script src="/app.js" defer></script>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" defer></script>
</head>
<body>
<main>
<aside>
  <header>
    <img src="/icon.svg" alt="">
    <div>
      <h1>Send a file privately</h1>
      <p>Test files for <a href="${REPO}">Autodesk Import for SolidCraft</a></p>
    </div>
  </header>
  <p>Only the maintainer can see your file. It is used to test the importer and stays private
  unless you allow otherwise.</p>
  <div class="more">
    <h2>How it works</h2>
    <ol>
      <li>Choose the file and how it may be used.</li>
      <li>Send it. You get a receipt.</li>
      <li>Mention the receipt in your GitHub issue.</li>
    </ol>
    <h2>Good to know</h2>
    <ul>
      <li>CAD files hold more than the shape: names of parts and files, folder paths, the author.
      Check them before you send.</li>
      <li>Files are deleted here after 90 days, once they are in the project's private test collection.</li>
      <li><a href="${REPO}/blob/main/CONTRIBUTING.md#giving-test-files">More about test files</a></li>
    </ul>
  </div>
</aside>

<div class="card">
<form id="form">
  <div class="field">
    <label class="drop" id="drop">
      <input id="file" type="file" required accept=".zip,.7z,.f3d,.f3z,.ipt,.iam,.idw,.dwg,.ipj">
      <strong>Choose a file</strong> or drop it here
      <span class="chosen" id="chosen"></span>
    </label>
    <p class="hint">Fusion .f3d .f3z, Inventor .ipt .iam .idw .dwg, or a .zip with several files
    (an assembly with all its parts). Up to 2 GB.</p>
  </div>

  <div class="field">
    <span class="label">How may the file be used?</span>
    <label class="option"><input type="radio" name="terms" value="testing" checked>
      <div><b>Testing only</b><span>Kept private, never shared. Reports may show its file name, nothing more.</span></div></label>
    <label class="option"><input type="radio" name="terms" value="fixture">
      <div><b>Testing, and public as a test file</b><span>Added to the public repository for anyone to use
      (<a href="${REPO}/blob/main/CONTRIBUTING.md#terms">MIT or Apache-2.0</a>).</span></div></label>
  </div>

  <div class="row">
    <div class="field">
      <label class="label" for="issue">GitHub issue number <span class="hint">(optional)</span></label>
      <input id="issue" type="text" inputmode="numeric" pattern="[0-9]{0,6}" placeholder="e.g. 16" autocomplete="off">
    </div>
    <div class="field" id="creditField" hidden>
      <label class="label" for="credit">Your name for the credit <span class="hint">(optional)</span></label>
      <input id="credit" type="text" maxlength="100" autocomplete="name">
    </div>
  </div>

  <div class="field">
    <label class="label" for="note">Note <span class="hint">(optional)</span></label>
    <textarea id="note" rows="2" maxlength="500" placeholder="e.g. please don't show the file name either"></textarea>
  </div>

  <p class="notice more-narrow">CAD files hold more than the shape: names of parts and files, folder paths, the author.
  Check them before you send.</p>

  <label class="check"><input id="rights" type="checkbox" required>
    <span>I made this file myself, or I am allowed to share it.</span></label>

  <div class="send">
    <div class="cf-turnstile" data-sitekey="{{SITEKEY}}" data-action="upload" data-theme="auto"
      data-callback="onHuman" data-expired-callback="onHumanExpired" data-error-callback="onHumanExpired"></div>
    <button id="send" type="submit" disabled>Send</button>
  </div>
  <progress id="progress" value="0" max="1" hidden></progress>
  <p id="status" role="status">Tick the box “Verify you are human” to send.</p>
</form>

<div id="done" class="done" hidden>
  <h2>Thank you, your file arrived.</h2>
  <p>Your receipt:</p>
  <div class="receipt" id="receipt"></div>
  <p>Please mention it in your GitHub issue, so the file can be matched to it.</p>
</div>
</div>
</main>
</body>
</html>`;

export const APP_JS = `"use strict";
const $ = (id) => document.getElementById(id);
const say = (text, bad) => { $("status").textContent = text; $("status").className = bad ? "bad" : ""; };
let human = "";

window.onHuman = (token) => { human = token; $("send").disabled = false; say(""); };
window.onHumanExpired = () => { human = ""; $("send").disabled = true; say("Tick the box “Verify you are human” to send."); };

const mb = (n) => n >= 1e9 ? (n / 1e9).toFixed(2) + " GB" : (n / 1e6).toFixed(1) + " MB";
const showFile = () => { const f = $("file").files[0]; $("chosen").textContent = f ? f.name + " · " + mb(f.size) : ""; };
$("file").addEventListener("change", showFile);
const drop = $("drop");
drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", (e) => {
  e.preventDefault(); drop.classList.remove("over");
  if (e.dataTransfer.files.length) { $("file").files = e.dataTransfer.files; showFile(); }
});
for (const r of document.querySelectorAll("input[name=terms]")) {
  r.addEventListener("change", () => { $("creditField").hidden = $("form").terms.value !== "fixture"; });
}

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

// One part by XMLHttpRequest (fetch reports no upload progress); onBytes(n) as it goes.
function sendPart(n, chunk, token, onBytes) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", "/api/part?n=" + n);
    xhr.setRequestHeader("x-upload-token", token);
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => onBytes(e.loaded);
    xhr.onload = () => xhr.status === 200 ? resolve(xhr.response)
      : reject(Object.assign(new Error((xhr.response && xhr.response.error) || "Error " + xhr.status), { status: xhr.status }));
    xhr.onerror = () => reject(Object.assign(new Error("The connection broke off."), { status: 0 }));
    xhr.send(chunk);
  });
}

// A part is tried up to 6 times (a dropped connection or a server error), waiting longer each time.
async function sendPartRetrying(n, chunk, token, onBytes) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await sendPart(n, chunk, token, onBytes);
    } catch (err) {
      onBytes(0);
      if (attempt >= 6 || (err.status >= 400 && err.status < 500)) throw err;
      await new Promise((ok) => setTimeout(ok, Math.min(30000, 2000 * 2 ** (attempt - 1))));
    }
  }
}

const time = (s) => s < 60 ? Math.ceil(s) + " s" : Math.ceil(s / 60) + " min";
let sending = false;
window.addEventListener("beforeunload", (e) => { if (sending) e.preventDefault(); });

$("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = $("file").files[0];
  if (!file) return say("Choose a file first.", true);
  if (!$("rights").checked) return say("Please confirm that you may share the file.", true);
  if (!human) return say("Tick the box “Verify you are human” to send.", true);
  $("send").disabled = true;
  sending = true;
  let token;
  try {
    say("Starting…");
    const start = await call("POST", "/api/start", JSON.stringify({
      name: file.name, size: file.size, issue: $("issue").value.trim(), terms: $("form").terms.value,
      credit: $("credit").value, note: $("note").value, rights: true, turnstile: human,
    }), { "content-type": "application/json" });
    human = "";
    token = start.token;
    const count = Math.ceil(file.size / start.partBytes);
    const parts = new Array(count);
    const sent = new Array(count).fill(0);
    const began = Date.now();
    $("progress").hidden = false;
    let failed = false;
    const show = () => {
      if (failed) return;
      const done = sent.reduce((a, b) => a + b, 0);
      $("progress").value = done / file.size;
      const secs = (Date.now() - began) / 1000;
      const left = done > 0 && secs > 3 ? " · about " + time((file.size - done) / (done / secs)) + " left" : "";
      say("Sending… " + mb(done) + " of " + mb(file.size) + left + ". Keep this page open.");
    };
    let next = 0;
    const lane = async () => {
      while (next < count && !failed) {
        const i = next++;
        const chunk = file.slice(i * start.partBytes, Math.min((i + 1) * start.partBytes, file.size));
        parts[i] = await sendPartRetrying(i + 1, chunk, token, (b) => { sent[i] = b; show(); });
        sent[i] = chunk.size;
        show();
      }
    };
    await Promise.all([lane(), lane(), lane()].map((p) => p.catch((err) => { failed = true; throw err; })));
    say("Finishing…");
    await call("POST", "/api/complete", JSON.stringify({ token, parts }), { "content-type": "application/json" });
    sending = false;
    $("receipt").textContent = start.id;
    $("form").hidden = true;
    $("done").hidden = false;
  } catch (err) {
    sending = false;
    say("Sending failed: " + err.message + " Please try again.", true);
    $("progress").hidden = true;
    if (token) fetch("/api/abort", { method: "POST", body: JSON.stringify({ token }),
      headers: { "content-type": "application/json" } }).catch(() => {});
    human = "";
    if (window.turnstile) window.turnstile.reset();
  }
});
`;
