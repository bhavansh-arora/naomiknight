#!/usr/bin/env node
/* ==========================================================================
   Naomi Knight: static site builder (no dependencies)
   node build.mjs  →  writes every page to the repo root, plus
   assets/css/main.css, assets/js/pages.js, sitemap.xml and robots.txt.

   Page sources: src/pages/*.html. The first line is a meta block:
     <!--meta {"title": "...", "description": "...", "nav": "programs", ...} -->
   Includes:  {{> partial-name}}   (src/partials/partial-name.html)
   Values:    {{site.email}}  {{page.title}}  {{year}}
   Images:    <x-img src="library" alt="..." sizes="(min-width: 900px) 50vw, 100vw" class="..." eager></x-img>
   ========================================================================== */
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, "src");
const read = (p) => fs.readFileSync(p, "utf8");
const site = JSON.parse(read(path.join(SRC, "site.json")));
const year = new Date().getFullYear();

/* ---------- Image manifest (widths + intrinsic size of each WebP) ---------- */
function webpSize(file) {
  const b = fs.readFileSync(file);
  const fourcc = b.toString("ascii", 12, 16);
  if (fourcc === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (fourcc === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (fourcc === "VP8L") {
    const bits = b.readUInt32LE(21);
    return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
  }
  throw new Error("Unknown WebP: " + file);
}
const IMG_DIR = path.join(ROOT, "assets/img");
const images = {};
for (const f of fs.readdirSync(IMG_DIR)) {
  const m = f.match(/^(.+)-(\d+)\.webp$/);
  if (!m) continue;
  const s = webpSize(path.join(IMG_DIR, f));
  (images[m[1]] ||= []).push({ w: +m[2], file: f, ...s });
}
for (const k in images) images[k].sort((a, b) => a.w - b.w);

function attr(tag, name) {
  const m = tag.match(new RegExp("\\s" + name + '="([^"]*)"'));
  return m ? m[1] : null;
}
function expandImg(tag) {
  const name = attr(tag, "src");
  const set = images[name];
  if (!set) throw new Error("x-img: no image named " + name);
  const eager = /\seager(\s|>|=)/.test(tag);
  const alt = attr(tag, "alt") ?? "";
  const cls = attr(tag, "class");
  const sizes = attr(tag, "sizes") || "100vw";
  const style = attr(tag, "style");
  const pick = set.find((s) => s.w >= 1100) || set[set.length - 1];
  const big = set[set.length - 1];
  return `<img src="assets/img/${pick.file}" srcset="${set.map((s) => `assets/img/${s.file} ${s.w}w`).join(", ")}" sizes="${sizes}" width="${big.w}" height="${big.h}" alt="${alt}"${cls ? ` class="${cls}"` : ""}${style ? ` style="${style}"` : ""} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

/* ---------- Templating ---------- */
const partialCache = {};
function partial(name) {
  if (!partialCache[name]) {
    const p = path.join(SRC, "partials", name + ".html");
    if (!fs.existsSync(p)) throw new Error("Missing partial: " + name);
    partialCache[name] = read(p);
  }
  return partialCache[name];
}
function lookup(vars, key) {
  return key.split(".").reduce((o, k) => (o == null ? undefined : o[k]), vars);
}
function render(tpl, vars, depth = 0) {
  if (depth > 12) throw new Error("Partial nesting too deep");
  tpl = tpl.replace(/{{>\s*([\w-]+)\s*}}/g, (_, n) => render(partial(n), vars, depth + 1));
  tpl = tpl.replace(/{{\s*([\w.]+)\s*}}/g, (_, k) => {
    const v = lookup(vars, k);
    return v == null ? "" : String(v);
  });
  return tpl;
}

/* ---------- Knight (inline once per page, in the footer) ---------- */
const knightSvg = read(path.join(IMG_DIR, "knight.svg"));
const knightInner = knightSvg.slice(knightSvg.indexOf(">") + 1, knightSvg.lastIndexOf("</svg>"))
  .replace(/<path /g, '<path class="kp" ');
const knightViewBox = knightSvg.match(/viewBox="([^"]+)"/)[1];

/* ---------- Navigation ---------- */
function navLinks(current) {
  return site.nav.map((n) =>
    `<a href="${n.href}" class="nav__link${n.key === current ? " is-current" : ""}"${n.key === current ? ' aria-current="page"' : ""} data-patch="${n.patch}">${n.label}</a>`
  ).join("");
}
function menuLinks(current) {
  const all = site.nav.concat(site.menuExtra);
  return all.map((n, i) =>
    `<li><a href="${n.href}" class="menu__link${n.key === current ? " is-current" : ""}"${n.key === current ? ' aria-current="page"' : ""} style="--patch: var(--k-${n.patch})"><span class="menu__num">${String(i + 1).padStart(2, "0")}</span><span class="menu__txt">${n.label}</span></a></li>`
  ).join("");
}

/* ---------- CSS bundle ---------- */
const cssDir = path.join(SRC, "css");
const css = fs.readdirSync(cssDir).filter((f) => f.endsWith(".css")).sort()
  .map((f) => `/* ===== ${f} ===== */\n` + read(path.join(cssDir, f))).join("\n");
fs.writeFileSync(path.join(ROOT, "assets/css/main.css"), css);

/* ---------- Asset versions (cache busting + new-deploy detection) ---------- */
const ver = (f) => crypto.createHash("sha1").update(fs.readFileSync(path.join(ROOT, f))).digest("hex").slice(0, 8);
const v = {};
for (const [k, f] of Object.entries({ css: "assets/css/main.css", fonts: "assets/css/fonts.css", site: "assets/js/site.js", motion: "assets/js/motion.js", tools: "assets/js/tools.js", config: "assets/js/config.js" })) v[k] = ver(f);

/* ---------- Pages ---------- */
const pagesDir = path.join(SRC, "pages");
const pageFiles = fs.readdirSync(pagesDir).filter((f) => f.endsWith(".html")).sort();
const curtainTitles = {};
const sitemap = [];

const defaultSchema = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "Naomi Knight",
  url: site.url + "/",
  email: site.email,
  image: site.url + "/assets/img/og.png",
  description: "Leadership programs, mentoring, Trusted Adviser consulting and keynote speaking with Naomi Knight: strategist, leader, writer and emotional labour expert.",
  address: { "@type": "PostalAddress", addressLocality: "Goulburn", addressRegion: "NSW", postalCode: "2580", addressCountry: "AU" },
  areaServed: "Australia",
  founder: { "@type": "Person", name: "Naomi Knight", sameAs: [site.linkedin, site.instagram] }
};

for (const file of pageFiles) {
  let src = read(path.join(pagesDir, file));
  const m = src.match(/^<!--meta\s+([\s\S]*?)-->\s*/);
  if (!m) throw new Error("Missing meta block in " + file);
  const meta = JSON.parse(m[1]);
  src = src.slice(m[0].length);
  const slug = file.replace(/\.html$/, "");
  const outName = slug + ".html";
  const pathPart = slug === "index" ? "" : outName;
  const page = Object.assign({
    slug,
    canonical: site.url + "/" + pathPart,
    accent: "pink",
    theme: "ink",
    robots: "index, follow",
    ogImage: site.url + "/assets/img/og.png",
    bodyClass: "",
    ctaClass: "",
    ctaTitle: "Start a conversation <em>&amp; make a difference</em> today.",
    ctaText: "Get in touch for a simple, obligation-free chat. I will help you understand what you do, why you do it and when you do it, so you can decide how to move forward."
  }, meta);
  const schemas = [defaultSchema].concat(meta.schema ? [].concat(meta.schema) : []);
  page.schemaJson = schemas.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join("\n");
  curtainTitles[slug] = page.curtain || page.title;

  const vars = {
    site, page, year, v,
    nav: navLinks(page.nav),
    menu: menuLinks(page.nav),
    knight: `<svg class="knight-svg" viewBox="${knightViewBox}" aria-hidden="true" focusable="false">${knightInner}</svg>`,
    knightViewBox
  };
  vars.content = render(src, vars);
  let html = render(partial("layout"), vars);
  html = html.replace(/<x-img\b[^>]*>(?:<\/x-img>)?/g, expandImg);
  /* GitHub Pages serves 404.html at any missing path, so anchor its relative links to the site root */
  if (slug === "404") {
    html = html
      .replace(/\b(href|src)="(?!https?:|#|\/|mailto:|tel:|data:|\{)/g, '$1="/')
      .replace(/(srcset="|, )assets\//g, "$1/assets/");
  }
  fs.writeFileSync(path.join(ROOT, outName), html);
  if (!/noindex/.test(page.robots) && slug !== "404") sitemap.push(page.canonical);
  console.log("built", outName);
}

/* ---------- Curtain titles for in-place page transitions ---------- */
fs.writeFileSync(path.join(ROOT, "assets/js/pages.js"),
  "/* Generated by build.mjs */\nwindow.NK_PAGES = " + JSON.stringify(curtainTitles) + ";\n");

/* ---------- Sitemap + robots ---------- */
fs.writeFileSync(path.join(ROOT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  sitemap.map((u) => `  <url><loc>${u}</loc></url>`).join("\n") + "\n</urlset>\n");
fs.writeFileSync(path.join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /preview-pack.html\nSitemap: ${site.url}/sitemap.xml\n`);
console.log("done:", pageFiles.length, "pages");
