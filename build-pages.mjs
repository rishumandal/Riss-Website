// build-pages.mjs — makes a real, readable page for every poem and story,
// plus sitemap.xml and robots.txt, so Google and WhatsApp/Instagram previews can see them.
//
//   node build-pages.mjs              uses data/poems.json and data/stories.json
//   node build-pages.mjs --live       first downloads the latest poems and stories from Supabase
//
// Change SITE_BASE below (or set the SITE_BASE environment variable) when you pick your domain.

import fs from "node:fs";
import path from "node:path";

const SITE_BASE = (process.env.SITE_BASE || "https://rishumandal.github.io/Riss-Website").replace(/\/+$/, "");
const SB_URL = "https://sbbzempojmetasgrutyy.supabase.co";
const SB_KEY = "sb_publishable_Mhd4B7me4pJnZY_AmZ2dbg_12TPiAbA"; // publishable key, safe to be public (RLS protects writes)
const OG_IMAGE = `${SITE_BASE}/og-image.jpg`;
const ROOT = path.dirname(new URL(import.meta.url).pathname);

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s ?? "").toLowerCase().replace(/[‘’‛]/g, "'").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
// Same slug rule as the site itself (whispers.html), so old #links keep matching.
const slug = (t) => norm(t).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "item";
const uniqueSlugs = (items) => {
  const seen = {};
  return items.map((it) => {
    const s = slug(it.title);
    seen[s] = (seen[s] || 0) + 1;
    return { ...it, slug: seen[s] > 1 ? `${s}-${seen[s]}` : s };
  });
};
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const clip = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…");

async function fetchTable(table, select) {
  const res = await fetch(`${SB_URL}/rest/v1/${table}?select=${select}&order=created_at.asc`, {
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
  });
  if (!res.ok) throw new Error(`Supabase ${table}: HTTP ${res.status}`);
  return res.json();
}
const readJson = (f) => (fs.existsSync(path.join(ROOT, f)) ? JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8")) : []);

if (process.argv.includes("--live")) {
  const poems = await fetchTable("poems", "id,title,body");
  const stories = await fetchTable("stories", "id,title,kind,tag,price,url,ages,about");
  fs.mkdirSync(path.join(ROOT, "data"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "data/poems.json"), JSON.stringify(poems, null, 2));
  fs.writeFileSync(path.join(ROOT, "data/stories.json"), JSON.stringify(stories, null, 2));
  console.log(`Downloaded ${poems.length} poems and ${stories.length} stories.`);
}

const poems = uniqueSlugs(readJson("data/poems.json"));
const stories = uniqueSlugs(readJson("data/stories.json"));

const NAV = `<nav class="top" aria-label="Riss"><a href="../index.html">Riss</a><a href="../whispers.html">Whispers</a><a href="../shelf.html">The Shelf</a><a href="../hand-behind-the-page.html">The Hand Behind the Pages</a></nav>`;

const CSS = `
:root{--wood:#2a1710;--wood2:#3a2217;--paper:#dcc59d;--paper2:#cfb287;--ink:#2b1a10;--ink2:#5a4030;--gold:#c9a45c;--wine:#6e2c3a;--cream:#ecd9b3}
*{box-sizing:border-box}
html{background:var(--wood)}
body{margin:0;min-height:100vh;background:linear-gradient(180deg,var(--wood),var(--wood2));color:var(--cream);font-family:"Cormorant Garamond",Georgia,serif;font-size:20px;line-height:1.55}
.top{display:flex;flex-wrap:wrap;gap:6px 22px;justify-content:center;padding:18px 16px 6px;font-size:17px}
.top a{color:var(--gold);text-decoration:none;letter-spacing:.04em}
.top a:hover,.top a:focus-visible{color:var(--cream);text-decoration:underline}
main{max-width:640px;margin:18px auto 0;padding:0 16px 60px}
.sheet{background:var(--paper);color:var(--ink);border-radius:6px;padding:34px 30px 26px;box-shadow:0 14px 40px rgba(0,0,0,.45);border:1px solid var(--gold)}
h1{font-weight:600;font-size:clamp(30px,6vw,40px);line-height:1.15;margin:0 0 4px;text-align:center}
.by{text-align:center;font-style:italic;color:var(--ink2);margin:0 0 22px}
.rule{width:140px;height:2px;background:var(--wine);opacity:.55;margin:0 auto 24px;border:0}
.sheet p{margin:0 0 1.15em}
.poem p{white-space:pre-line}
.sign{font-family:"Mrs Saint Delafield","La Belle Aurore",cursive;color:var(--wine);font-size:64px;line-height:1;text-align:right;margin:6px 6px 0}
.facts{font-style:italic;color:var(--ink2);text-align:center;margin:-6px 0 18px}
.go{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin:26px 0 0}
.btn{display:inline-block;padding:10px 20px;border-radius:999px;border:1px solid var(--gold);color:var(--cream);background:var(--wood);text-decoration:none;font-size:18px;letter-spacing:.03em}
.btn:hover,.btn:focus-visible{background:var(--wine)}
.more{margin-top:34px;text-align:center}
.more h2{font-size:18px;font-weight:400;font-style:italic;color:var(--gold);margin:0 0 8px}
.more a{color:var(--cream)}
footer{text-align:center;color:var(--gold);opacity:.8;font-size:15px;padding:0 16px 34px}
`;

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Mrs+Saint+Delafield&display=swap" rel="stylesheet">`;

function page({ title, description, canonical, type, jsonld, body }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="theme-color" content="#2a1710">
<meta property="og:site_name" content="Riss">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(OG_IMAGE)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(OG_IMAGE)}">
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>
${FONTS}
<style>${CSS}</style>
<style>@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}::view-transition-old(root),::view-transition-new(root){animation-duration:.6s}}</style>
</head>
<body>
${NAV}
<main>
${body}
</main>
<footer>&copy; ${new Date().getFullYear()} Riss. All words and pictures belong to Riss.</footer>
</body>
</html>
`;
}

function poemPage(p, all) {
  const paras = String(p.body || "").trim().split(/\n\s*\n/).filter(Boolean);
  const firstLine = (paras[0] || "").split("\n")[0].trim().replace(/[\s,;:\u2014-]+$/, "");
  const url = `${SITE_BASE}/poems/${p.slug}.html`;
  const others = all.filter((q) => q.slug !== p.slug);
  const body = `<article class="sheet poem">
<h1>${esc(p.title)}</h1>
<p class="by">a poem by Riss</p>
<hr class="rule">
${paras.map((x) => `<p>${esc(x.trim())}</p>`).join("\n")}
<p class="sign" aria-label="Riss">Riss</p>
</article>
<div class="go"><a class="btn" href="../whispers.html#${esc(p.slug)}">Open it as a sealed letter</a></div>
${others.length ? `<section class="more"><h2>More whispers</h2>${others.map((q) => `<div><a href="${esc(q.slug)}.html">${esc(q.title)}</a></div>`).join("")}</section>` : ""}`;
  return page({
    title: `${p.title} · a poem by Riss`,
    description: clip(`${firstLine} — a poem by Riss.`, 160),
    canonical: url,
    type: "article",
    jsonld: { "@context": "https://schema.org", "@type": "CreativeWork", name: p.title, genre: "Poem", inLanguage: "en", author: { "@type": "Person", name: "Riss" }, url, text: String(p.body || "") },
    body,
  });
}

function storyPage(s) {
  const url = `${SITE_BASE}/stories/${s.slug}.html`;
  const link = safeUrl(s.url);
  let ages = String(s.ages || "").trim();
  if (ages && /^\d/.test(ages)) ages = `Ages ${ages}`;
  const about = /[\p{L}\p{N}]/u.test(s.about || "") ? String(s.about).trim() : "";
  const desc = clip([s.tag, about].filter(Boolean).join(" — ") || `${s.title}, ${s.kind ? s.kind.toLowerCase() + " " : ""}by Riss.`, 160);
  const body = `<article class="sheet">
<h1>${esc(s.title)}</h1>
<p class="by">${esc(s.kind ? s.kind + " by Riss" : "by Riss")}</p>
<hr class="rule">
${s.tag ? `<p><em>${esc(s.tag)}</em></p>` : ""}
${ages ? `<p class="facts">${esc(ages)}</p>` : ""}
${about ? about.split(/\n\s*\n/).map((x) => `<p>${esc(x.trim())}</p>`).join("\n") : ""}
${s.price ? `<p class="facts">${esc(s.price)}</p>` : ""}
<p class="sign" aria-label="Riss">Riss</p>
</article>
<div class="go">${link ? `<a class="btn" href="${esc(link)}" rel="noopener">Read it on Gumroad</a>` : ""}<a class="btn" href="../shelf.html">Back to The Shelf</a></div>`;
  return page({
    title: `${s.title} · by Riss`,
    description: desc,
    canonical: url,
    type: "book",
    jsonld: { "@context": "https://schema.org", "@type": "Book", name: s.title, author: { "@type": "Person", name: "Riss" }, inLanguage: "en", url, description: about || undefined, ...(link ? { offers: { "@type": "Offer", url: link } } : {}) },
    body,
  });
}

function write(rel, content) {
  const f = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
}
// Start clean so deleted poems/stories don't leave stale pages behind.
for (const d of ["poems", "stories"]) fs.rmSync(path.join(ROOT, d), { recursive: true, force: true });

poems.forEach((p) => write(`poems/${p.slug}.html`, poemPage(p, poems)));
stories.forEach((s) => write(`stories/${s.slug}.html`, storyPage(s)));

// Tell whispers.html which poems now have their own page, so "copy link" only hands out links that exist.
{
  const wf = path.join(ROOT, "whispers.html");
  if (fs.existsSync(wf)) {
    const src = fs.readFileSync(wf, "utf8");
    const out = src.replace(/\/\*PAGES\*\/\[[^\]]*\]\/\*END\*\//, `/*PAGES*/${JSON.stringify(poems.map((p) => p.slug))}/*END*/`);
    if (out !== src) fs.writeFileSync(wf, out);
  }
}

const urls = [
  ["", "1.0"], ["whispers.html", "0.9"], ["shelf.html", "0.9"], ["hand-behind-the-page.html", "0.6"], ["whisper-for-someone.html", "0.5"], ["guest-whispers.html", "0.7"],
  ...poems.map((p) => [`poems/${p.slug}.html`, "0.8"]),
  ...stories.map((s) => [`stories/${s.slug}.html`, "0.8"]),
];
// No <lastmod> dates on purpose: a date that changes every day would make the daily rebuild commit something even when nothing changed.
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, pr]) => `  <url><loc>${esc(`${SITE_BASE}/${u}`)}</loc><priority>${pr}</priority></url>`).join("\n")}\n</urlset>\n`);
write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /writing-desk.html\nDisallow: /reset-password.html\n\nSitemap: ${SITE_BASE}/sitemap.xml\n`);

console.log(`Built ${poems.length} poem pages, ${stories.length} story pages, sitemap.xml and robots.txt for ${SITE_BASE}`);
