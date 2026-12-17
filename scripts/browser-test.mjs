// node scripts/browser-test.mjs BASE FILE: needs `wrangler dev --var TURNSTILE_SITEKEY:1x00000000000000000000AA` and
// `google-chrome --headless=new --remote-debugging-port=9333` running (README "Development").
// Drives the page in headless Chrome over CDP: file, rights, Turnstile test key, Send, wait for the receipt.
const port = 9333, base = process.argv[2];
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((ok) => ws.addEventListener("open", ok));
let id = 0; const waiting = new Map();
ws.addEventListener("message", (m) => { const d = JSON.parse(m.data); if (waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); } });
const send = (method, params = {}) => new Promise((ok) => { const i = ++id; waiting.set(i, ok); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true })).result.result.value;
await send("Page.navigate", { url: base });
await new Promise((ok) => setTimeout(ok, 5000));
const doc = await send("DOM.getDocument");
const node = await send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "#file" });
await send("DOM.setFileInputFiles", { nodeId: node.result.nodeId, files: [process.argv[3]] });
await evalJs(`document.getElementById("file").dispatchEvent(new Event("change")); document.getElementById("rights").checked = true; document.getElementById("issue").value = "16";`);
for (let i = 0; i < 20 && (await evalJs(`document.getElementById("send").disabled`)); i++) await new Promise((ok) => setTimeout(ok, 500));
console.log("send enabled:", !(await evalJs(`document.getElementById("send").disabled`)));
await evalJs(`document.getElementById("send").click()`);
const seen = new Set();
for (let i = 0; i < 240; i++) {
  const st = await evalJs(`document.getElementById("status").textContent`);
  if (st && !seen.has(st.replace(/[\d.]+/g, "#"))) { seen.add(st.replace(/[\d.]+/g, "#")); console.log("status:", st); }
  const receipt = await evalJs(`document.getElementById("done").hidden ? "" : document.getElementById("receipt").textContent`);
  if (receipt) { console.log("receipt:", receipt); process.exit(0); }
  if (/failed/.test(st)) process.exit(1);
  await new Promise((ok) => setTimeout(ok, 500));
}
process.exit(1);
