// Tiny stand-in for the Packed Day API so e2e never touches the real CRM.
// The site's server actions call it server-side, which page.route can't see, so
// the tests read what was posted back from GET /__requests.
import { createServer } from "node:http";

const port = Number(process.env.MOCK_PACKED_DAY_PORT || 4417);
/** @type {Array<{ path: string; auth: string | undefined; body: unknown }>} */
let requests = [];
let failing = false;

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const json = (status, body) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };

  if (url.pathname === "/__requests") return json(200, requests);
  if (url.pathname === "/__reset") {
    requests = [];
    failing = url.searchParams.get("fail") === "1";
    return json(200, { ok: true });
  }
  if (url.pathname === "/__health") return json(200, { ok: true });

  let raw = "";
  req.on("data", (chunk) => (raw += chunk));
  req.on("end", () => {
    let body = null;
    try {
      body = JSON.parse(raw);
    } catch {}
    requests.push({ path: url.pathname, auth: req.headers.authorization, body });
    if (failing) return json(500, { ok: false, error: "mock-failure" });
    json(200, { ok: true });
  });
}).listen(port, "127.0.0.1", () => console.log(`mock packed day on ${port}`));
