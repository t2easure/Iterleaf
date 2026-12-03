// 서버 없이 더블클릭으로 여는 단일 HTML을 만든다: share/study-planner.html
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";

const tmp = "share/.tmp";
mkdirSync(tmp, { recursive: true });
await build({
  entryPoints: ["scripts/html-entry.tsx"],
  bundle: true,
  minify: true,
  format: "iife",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  outfile: `${tmp}/app.js`,
  logLevel: "warning",
});
execFileSync("npx", ["@tailwindcss/cli", "-i", "app/globals.css", "-o", `${tmp}/app.css`, "--minify"], { stdio: "ignore" });
const js = readFileSync(`${tmp}/app.js`, "utf8").replaceAll("</script", "<\\/script");
// 글꼴 파일을 HTML 안에 넣어 어디서 열어도 같은 글꼴로 보이게 한다
const font = readFileSync("public/fonts/PretendardVariable.woff2").toString("base64");
const css = readFileSync(`${tmp}/app.css`, "utf8").replaceAll(/url\(["']?\/fonts\/PretendardVariable\.woff2["']?\)/g, `url(data:font/woff2;base64,${font})`);
const icon = readFileSync("app/icon.svg").toString("base64");
writeFileSync(
  "share/study-planner.html",
  `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Iterleaf</title><link rel="icon" href="data:image/svg+xml;base64,${icon}"><style>${css}</style></head><body class="min-h-dvh"><div id="root"></div><script>${js}</script></body></html>`,
);
rmSync(tmp, { recursive: true });
console.log("share/study-planner.html");
