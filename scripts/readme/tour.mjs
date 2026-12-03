// README 맨 위 움직이는 미리보기(docs/screenshots/tour.gif): 단일 HTML을 가상 예시 데이터로 열어 둘러보는 장면을 녹화한다.
// 쓰는 법: npm run build:html 뒤  npx -y -p playwright-core node scripts/readme/tour.mjs   (ffmpeg 필요)
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { seed } from "./seed.mjs";

const dir = mkdtempSync(`${tmpdir()}/tour-`);
const b = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir, size: { width: 1280, height: 800 } } });
const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("dialog", (d) => d.dismiss());
await p.goto(new URL("../../share/study-planner.html", import.meta.url).href); await p.waitForTimeout(1500);
await p.evaluate(() => localStorage.setItem("study-planner-chat", JSON.stringify({ state: { theme: "light" }, version: 0 })));
await p.evaluate(seed);
await p.reload(); await p.waitForTimeout(2500);
const start = Date.now();
const nav = (name) => p.getByRole("navigation", { name: "메뉴" }).getByRole("button", { name, exact: true }).click();
await p.waitForTimeout(1800);
await p.locator("[aria-label='시험 일정 레일'] > div[tabindex]").first().hover(); await p.waitForTimeout(1600);
await p.mouse.move(5, 5);
for (const n of ["전체 일정", "과목", "공부 기록"]) { await nav(n); await p.waitForTimeout(2300); }
await p.keyboard.press("Meta+k"); await p.waitForTimeout(400);
await p.keyboard.type("고윳값", { delay: 120 }); await p.waitForTimeout(1200);
await p.keyboard.press("Escape"); await nav("오늘"); await p.waitForTimeout(1800);
const len = (Date.now() - start) / 1000;
await ctx.close(); await b.close();
if (errs.length) throw new Error(errs.join(" | "));
const v = `${dir}/${readdirSync(dir)[0]}`;
// 녹화는 페이지를 연 순간부터라, 둘러보기 구간만 끝에서부터 잘라 쓴다
execFileSync("ffmpeg", ["-v", "error", "-y", "-sseof", `-${len}`, "-i", v, "-vf", "fps=12,scale=880:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle", "docs/screenshots/tour.gif"]);
rmSync(dir, { recursive: true });
console.log("docs/screenshots/tour.gif", `${len.toFixed(1)}초`);
