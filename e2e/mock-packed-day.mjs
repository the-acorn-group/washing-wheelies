// Tiny stand-in for the Packed Day API so e2e never touches the real CRM.
// The site's server actions call it server-side, which page.route can't see, so
// the tests read what was posted back from GET /__requests.
//
// It also stands in for Washing Wheelies' booking page, which /book reads
// on the server and books through from the browser (@packedday/booking), with
// a form shaped like the one set up in Packed Day: the postcode, which turns
// away anywhere outside Washing Wheelies' areas, how often (the round only in
// its four councils), the bins (priced by plan), when to come, a day for a
// one-off on a date, then details.
import { createServer } from "node:http";

const port = Number(process.env.MOCK_PACKED_DAY_PORT || 4417);
/** @type {Array<{ path: string; auth: string | undefined; body: unknown }>} */
let requests = [];
let failing = false;

/** The flow as Packed Day's parser leaves it (parseBookingFlow). */
const FLOW = {
  "askService": false,
  "steps": [
    {
      "id": "bins",
      "kind": "questions",
      "title": "Which bins do you have?",
      "intro": "Tick what's on your drive. Most households go with one general and one recycling.",
      "questions": [
        {
          "id": "postcode",
          "kind": "postcode",
          "label": "Your postcode",
          "line": "The regular round runs in Chertsey, Weybridge, Addlestone, New Haw, Byfleet, Woking, Shepperton and Sunbury.",
          "required": true,
          "choices": [],
          "groups": [],
          "when": null,
          "max": 0,
          "pricing": []
        },
        {
          "id": "plan",
          "kind": "choice",
          "label": "How often?",
          "line": "",
          "required": true,
          "choices": [
            {
              "id": "monthly",
              "label": "Regular clean, every 4 weeks",
              "price": 0,
              "line": "£5 a bin, minimum two bins, and we wash your food caddy free.",
              "badge": "",
              "icon": "",
              "offer": null,
              "group": "",
              "plan": "recurring",
              "postcodes": ["GU21", "GU22", "GU25", "KT7", "KT8", "KT10", "KT11", "KT12", "KT13", "KT14", "KT15", "KT16", "TW15", "TW16", "TW17", "TW18", "TW19", "TW20"],
              "areas": ["round"]
            },
            {
              "id": "one-off",
              "label": "Just a one-off clean",
              "price": 0,
              "line": "£10 for one bin, £15 for two, £25 for three or £30 for four.",
              "badge": "",
              "icon": "",
              "offer": null,
              "group": "",
              "plan": "one-off",
              "postcodes": []
            }
          ],
          "groups": [],
          "when": null,
          "max": 0,
          "pricing": []
        },
        {
          "id": "bins",
          "kind": "count",
          "label": "Your bins",
          "line": "Up to four of each. Got more, or a 1100L Eurobin? Call us and we'll price it.",
          "required": true,
          "choices": [
            {
              "id": "general",
              "label": "General waste",
              "price": 0,
              "line": "Black or grey lid, weekly or fortnightly",
              "badge": "",
              "icon": "",
              "offer": null,
              "group": "",
              "plan": "",
              "postcodes": []
            },
            {
              "id": "recycling",
              "label": "Recycling",
              "price": 0,
              "line": "Blue or green lid, mixed paper and plastic",
              "badge": "",
              "icon": "",
              "offer": null,
              "group": "",
              "plan": "",
              "postcodes": []
            },
            {
              "id": "garden",
              "label": "Garden waste",
              "price": 0,
              "line": "Brown or green lid, seasonal collection",
              "badge": "",
              "icon": "",
              "offer": null,
              "group": "",
              "plan": "",
              "postcodes": []
            },
            {
              "id": "food",
              "label": "Food waste",
              "price": 0,
              "line": "Small kerbside caddy, weekly",
              "badge": "",
              "icon": "",
              "offer": null,
              "group": "",
              "plan": "",
              "postcodes": []
            }
          ],
          "groups": [],
          "when": null,
          "max": 4,
          "pricing": [
            {
              "id": "round",
              "when": {
                "question": "plan",
                "is": [
                  "monthly"
                ]
              },
              "each": 5,
              "tiers": [],
              "min": 2,
              "items": [
                "general",
                "recycling",
                "garden"
              ]
            },
            {
              "id": "once",
              "when": {
                "question": "plan",
                "is": [
                  "one-off"
                ]
              },
              "each": 5,
              "tiers": [
                10,
                15,
                25,
                30
              ],
              "min": 1,
              "items": []
            }
          ]
        }
      ],
      "when": null
    },
    {
      "id": "day",
      "kind": "questions",
      "title": "When should we come?",
      "intro": "We clean right after the council empties your bins.",
      "questions": [
        {
          "id": "how",
          "kind": "choice",
          "label": "When suits you?",
          "line": "",
          "required": true,
          "choices": [
            {
              "id": "bin-day",
              "label": "On my bin collection day",
              "price": 0,
              "line": "We clean right after the council empties your bins.",
              "badge": "",
              "icon": "",
              "offer": null,
              "group": "",
              "plan": "",
              "postcodes": []
            },
            {
              "id": "date",
              "label": "A date that suits me",
              "price": 0,
              "line": "Handy if your bins have just been emptied.",
              "badge": "",
              "icon": "",
              "offer": null,
              "group": "",
              "plan": "",
              "postcodes": []
            }
          ],
          "groups": [],
          "when": {
            "question": "plan",
            "is": [
              "one-off"
            ]
          },
          "max": 0,
          "pricing": []
        },
        {
          "id": "binday",
          "kind": "weekday",
          "label": "Which day are your bins emptied?",
          "line": "Not sure? Pick your best guess. We double-check it against the council's routes anyway.",
          "required": true,
          "choices": [],
          "groups": [],
          "when": {
            "question": "plan",
            "is": [
              "monthly"
            ]
          },
          "max": 0,
          "pricing": []
        },
        {
          "id": "binday-once",
          "kind": "weekday",
          "label": "Which day are your bins emptied?",
          "line": "Not sure? Pick your best guess. We double-check it against the council's routes anyway.",
          "required": true,
          "choices": [],
          "groups": [],
          "when": {
            "question": "how",
            "is": [
              "bin-day"
            ]
          },
          "max": 0,
          "pricing": []
        }
      ],
      "when": null
    },
    {
      "id": "when",
      "kind": "when",
      "title": "Pick a date",
      "intro": "Bins need to be empty on the day. We'll confirm the slot by email.",
      "questions": [],
      "when": {
        "question": "how",
        "is": [
          "date"
        ]
      }
    },
    {
      "id": "details",
      "kind": "details",
      "title": "Last bit, your details",
      "intro": "We'll confirm your clean by email, usually within a few hours.",
      "questions": [],
      "when": null
    }
  ],
  "days": "day",
  "dayPart": false,
  "require": {
    "phone": true,
    "postcode": true,
    "address": true
  },
  "button": "request",
  "areas": [],
  // Where Washing Wheelies work (Settings -> Where you work in Packed Day),
  // as Packed Day fills it in for the form: their 24 councils' districts.
  "gate": true,
  "covers": ["BH24", "BH25", "CR3", "CR6", "GU1", "GU2", "GU3", "GU4", "GU5", "GU6", "GU7", "GU8", "GU9", "GU10", "GU11", "GU12", "GU14", "GU15", "GU16", "GU17", "GU18", "GU19", "GU20", "GU21", "GU22", "GU23", "GU24", "GU25", "GU26", "GU27", "GU30", "GU31", "GU32", "GU33", "GU34", "GU35", "GU46", "GU47", "GU51", "GU52", "KT7", "KT8", "KT10", "KT11", "KT12", "KT13", "KT14", "KT15", "KT16", "KT17", "KT18", "KT19", "KT20", "KT21", "KT22", "KT23", "KT24", "PO7", "PO8", "PO9", "PO10", "PO11", "PO12", "PO13", "PO14", "PO15", "PO16", "PO17", "RG2", "RG5", "RG6", "RG10", "RG12", "RG20", "RG21", "RG22", "RG23", "RG24", "RG25", "RG26", "RG27", "RG28", "RG29", "RG40", "RG41", "RG42", "RG45", "RH1", "RH2", "RH3", "RH4", "RH5", "RH6", "RH7", "RH8", "RH9", "SM7", "SO20", "SO21", "SO22", "SO23", "SO24", "SO25", "SO30", "SO31", "SO32", "SO40", "SO41", "SO42", "SO43", "SO45", "SO50", "SO51", "SO52", "SO53", "SO97", "SP6", "SP10", "SP11", "TW15", "TW16", "TW17", "TW18", "TW19", "TW20"],
  "coverTowns": ["Basingstoke", "Guildford", "Fareham", "Winchester"],
  // Anyone outside is offered the site's own waitlist, as set in Packed Day;
  // the real one is https://www.washingwheelies.co.uk/book/waitlist.
  "outside": { "label": "Join our waitlist", "url": `http://127.0.0.1:${process.env.SITE_PORT || 3417}/book/waitlist` },
  // "Email me this quote", under the total.
  "quote": true,
  "pay": "No card needed today. One-off cleans are paid by contactless card on the day; the regular round by direct debit.",
  "next": [
    {
      "title": "We confirm your slot",
      "line": "We double-check your address against the council's collection routes and email you, usually within a few hours."
    },
    {
      "title": "We clean on collection day",
      "line": "Once the lorry has been, we hot pressure-wash your bins inside and out. You don't need to be home."
    },
    {
      "title": "You hear from us either side",
      "line": "A text the morning of every clean, and a receipt straight after."
    }
  ],
  "sites": []
};

/** The next weekdays, as Packed Day lists the open days of a page booked by the day. */
function openDays() {
  const days = {};
  for (let i = 1, n = 0; n < 20; i++) {
    const d = new Date(Date.now() + i * 86_400_000);
    if (d.getUTCDay() % 6 === 0) continue;
    days[d.toISOString().slice(0, 10)] = [];
    n++;
  }
  return days;
}

function bookingPage() {
  const days = openDays();
  return {
    slug: "washing-wheelies",
    name: "Washing Wheelies",
    accent: { accent: "#006938", onAccent: "#ffffff", accentSoft: "#e3efe9", accentText: "#006938" },
    contactEmail: "hello@washingwheelies.co.uk",
    phone: "07767 720 683",
    wording: {
      title: "Book a clean",
      description: "Pick your bins and your clean day. No card needed today.",
      serviceLabel: "",
      askAddress: true,
      askPlan: false,
    },
    slotMinutes: 60,
    flow: FLOW,
    days,
    areaDays: {},
    firstDay: new Date().toISOString().slice(0, 10),
    lastDay: Object.keys(days).pop(),
  };
}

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

  // "Email me this quote": JSON from the browser, so it answers the preflight.
  if (url.pathname === "/api/book/washing-wheelies/quote") {
    res.setHeader("access-control-allow-origin", "*");
    res.setHeader("access-control-allow-headers", "Content-Type");
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      return res.end();
    }
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      requests.push({ path: url.pathname, auth: undefined, body: JSON.parse(raw || "{}") });
      json(200, { ok: true });
    });
    return;
  }

  // The booking page: read on the server, posted to from the browser as a
  // multipart form, so it answers any origin.
  if (url.pathname === "/api/book/washing-wheelies") {
    res.setHeader("access-control-allow-origin", "*");
    if (req.method === "GET") return json(200, bookingPage());
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      const fields = Object.fromEntries(
        [...raw.matchAll(/name="([^"]+)"\r\n\r\n([^\r]*)/g)].map((m) => [m[1], m[2]]),
      );
      requests.push({ path: url.pathname, auth: req.headers.authorization, body: fields });
      const firstName = (fields.name || "there").split(" ")[0];
      json(200, { done: { firstName, when: "Your clean day" } });
    });
    return;
  }

  let raw = "";
  req.on("data", (chunk) => (raw += chunk));
  req.on("end", () => {
    let body = null;
    try {
      body = JSON.parse(raw);
    } catch {
      // Not JSON: recorded as null.
    }
    requests.push({ path: url.pathname, auth: req.headers.authorization, body });
    if (failing) return json(500, { ok: false, error: "mock-failure" });
    json(200, { ok: true });
  });
}).listen(port, "127.0.0.1", () => console.log(`mock packed day on ${port}`));
