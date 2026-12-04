// Bakes the static pages (no framework): site/src/template.html + site/src/i18n.mjs -> site/dist/
//   node site/build.mjs          then   wrangler pages deploy site/dist --project-name ross-claude-wrapped   (from the repo root)
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pages } from "./src/i18n.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "dist");
const template = await readFile(join(here, "src/template.html"), "utf8");
const css = await readFile(join(here, "src/style.css"), "utf8");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const dir of ["assets", "fonts"]) await cp(join(here, dir), join(dist, dir), { recursive: true });

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
for (const p of Object.values(pages)) {
  const data = { ...p, css, scenes: p.scenes.map((s, i) => `<div><b>${String(i + 1).padStart(2, "0")}</b>${s}</div>`).join("") };
  const html = template.replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!(k in data)) throw new Error(`missing key ${k} in ${p.lang}`);
    // attribute-safe values (alt text, meta, titles) are escaped; HTML fragments (code tags, scenes, css) are not
    return /^(title|og_title|meta_desc|video_label|alt_|term_alt|skip)/.test(k) ? esc(String(data[k])) : String(data[k]);
  });
  const left = html.match(/\{\{\w+\}\}/);
  if (left) throw new Error(`unreplaced ${left[0]} in ${p.lang}`);
  const out = join(dist, p.path);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, html);
}

await writeFile(
  join(dist, "404.html"),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>404 · Claude Wrapped</title><style>body{background:#17171a;color:#fff;font:18px/1.6 ui-monospace,monospace;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center}a{color:#c8f07a}h1{font-size:64px;margin:0}</style></head><body><main><h1>404</h1><p>This page does not exist.</p><p><a href="/">claude wrapped</a> · <a href="/es/">español</a></p></main></body></html>`,
);
await writeFile(join(dist, "robots.txt"), "User-agent: *\nAllow: /\nSitemap: https://claude-wrapped.rossmel.com/sitemap.xml\n");
await writeFile(
  join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${Object.values(pages)
    .map((p) => `  <url><loc>${p.url}</loc><xhtml:link rel="alternate" hreflang="en" href="${pages.en.url}"/><xhtml:link rel="alternate" hreflang="es" href="${pages.es.url}"/></url>`)
    .join("\n")}\n</urlset>\n`,
);
await writeFile(
  join(dist, "_headers"),
  `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n\n/assets/*\n  Cache-Control: public, max-age=3600, must-revalidate\n\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n`,
);
console.log(`built ${Object.keys(pages).length} pages + 404, robots, sitemap -> ${dist}`);
