// Junta o build de demonstração num único HTML (CSS e JS embutidos) para publicar como link.
import fs from "node:fs";
import path from "node:path";
const dir = process.argv[2];
const out = process.argv[3];
const assets = path.join(dir, "assets");
const js = fs.readdirSync(assets).filter((f) => f.endsWith(".js")).map((f) => fs.readFileSync(path.join(assets, f), "utf8")).join("\n");
const css = fs.readdirSync(assets).filter((f) => f.endsWith(".css")).map((f) => fs.readFileSync(path.join(assets, f), "utf8")).join("\n");
const safeJs = js.replace(/<\/script/gi, "<\\/script");
const html = `<title>AgenticOS Demo</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&family=Fraunces:ital,opsz,wght@0,9..144,300..900;1,9..144,300..900&display=swap">
<style>
${css}
:root { color-scheme: dark; }
html, body { background: var(--bg); color: var(--text); }
</style>
<div id="root"></div>
<script type="module">
${safeJs}
</script>
`;
fs.writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(0) + " KB");
