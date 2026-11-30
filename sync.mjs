// Daily Substack sync for Dr. Kirstin Harvey's publications.
// Writes publications.json: original Notes and essays from Mesologue and
// Culture Intelligence Lab, merged with earlier results, de-duplicated and
// sorted newest first. A source that fails keeps its previous items.
// Runs on Node 20+ with no dependencies.
import fs from "node:fs";

const OUT = "publications.json";
const publications = [
  { key: "mesologue", name: "Mesologue", userId: 557020721, rss: "https://mesologue.substack.com/feed", essayLabel: "Essay", profile: "https://substack.com/@mesologue" },
  { key: "cultureintelligencelab", name: "Culture Intelligence Lab", userId: 570852916, rss: "https://cultureintelligencelab.substack.com/feed", essayLabel: "Research Essay", profile: "https://substack.com/@cultureintelligencelab" },
];

const clean = (t) => t.replace(/\s+/g, " ").trim();
const truncate = (t, n = 220) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, "")}...` : t);
const decode = (t) =>
  t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'");
const stripHtml = (t) => clean(decode(t).replace(/<[^>]+>/g, " "));

function splitHeadline(text) {
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const first = lines[0] ?? "";
  const m = first.match(/^(.{8,160}?[.!?])(\s|$)/);
  const head = m ? m[1] : first;
  const title = clean(m ? head : first.length > 140 ? `${first.slice(0, 137).trimEnd()}...` : first);
  return [title, clean(text.slice(text.indexOf(head) + head.length))];
}

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": "kirstinharvey.com publication sync" }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}

async function notes(p) {
  const data = await (await get(`https://substack.com/api/v1/reader/feed/profile/${p.userId}`)).json();
  return (data.items ?? [])
    .filter((i) => i.type === "comment" && i.context?.type === "note" && i.comment?.user_id === p.userId && !i.comment.ancestor_path && !i.comment.restacked && i.comment.body)
    .map((i) => {
      const [title, rest] = splitHeadline(i.comment.body);
      const url = `${p.profile}/note/c-${i.comment.id}`;
      return { id: url, publicationKey: p.key, publication: p.name, type: "Note", date: i.comment.date, title, excerpt: truncate(rest), url };
    });
}

async function essays(p) {
  const xml = await (await get(p.rss)).text();
  if (!/<rss|<channel/.test(xml)) throw new Error(`Not an RSS feed: ${p.rss}`);
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    const tag = (n) => decode(it.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`))?.[1] ?? "");
    const url = clean(tag("link"));
    return { id: url, publicationKey: p.key, publication: p.name, type: p.essayLabel, date: new Date(tag("pubDate")).toISOString(), title: clean(tag("title")), excerpt: truncate(stripHtml(tag("description"))), url };
  });
}

const previous = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : { items: [], sources: {} };
const sources = { ...previous.sources };
const fresh = [];
let failures = 0;

for (const p of publications) {
  for (const [kind, fn] of [["notes", notes], ["essays", essays]]) {
    const key = `${p.key}:${kind}`;
    try {
      const items = await fn(p);
      fresh.push(...items);
      sources[key] = { status: "ok", lastSuccess: new Date().toISOString(), count: items.length };
    } catch (e) {
      failures += 1;
      sources[key] = { ...sources[key], status: "failed", lastError: String(e.message ?? e) };
      console.warn(`${key} failed, keeping previous items: ${e.message ?? e}`);
    }
  }
}

const byUrl = new Map(previous.items.map((i) => [i.url, i]));
for (const i of fresh) byUrl.set(i.url, i);
const items = [...byUrl.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

fs.writeFileSync(OUT, `${JSON.stringify({ lastCheckedAt: new Date().toISOString(), sources, items }, null, 2)}\n`);
console.log(`Saved ${items.length} items (${fresh.length} retrieved this run, ${failures} source failures).`);
if (failures === publications.length * 2) process.exit(1);
