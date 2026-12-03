// README 맨 위 움직이는 미리보기(docs/screenshots/tour.gif): 단일 HTML을 가상 예시 데이터로 열어 둘러보는 장면을 녹화한다.
// 질문하기가 켜지도록 가짜 localhost 주소로 열고, 서버 API는 모두 가짜 응답(저장·AI 호출 없음)
// 쓰는 법: npm run build:html 뒤  npx -y -p playwright-core node scripts/readme/tour.mjs [ko|en]   (ffmpeg 필요, 영어는 tour-en.gif)
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { seed, chatAnswer, chatAnswerEn, dict } from "./seed.mjs";

const LANG = process.argv[2] || "ko", OUT = `docs/screenshots/tour${LANG === "en" ? "-en" : ""}.gif`;
const T = await dict(LANG);
const dir = mkdtempSync(`${tmpdir()}/tour-`);
const b = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir, size: { width: 1280, height: 800 } } });
await ctx.addInitScript((l) => localStorage.setItem("iterleaf-lang", l), LANG);
const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("dialog", (d) => d.dismiss());
const U = "http://localhost:3999/", html = readFileSync(new URL("../../share/study-planner.html", import.meta.url));
const ai = { provider: "codex", model: { claude: "", codex: "" }, effort: { notes: "high", other: "medium" }, claude: { installed: false, loggedIn: false }, codex: { installed: true, loggedIn: true }, login: null };
await p.route(`${U}**`, async (rt) => {
  const path = new URL(rt.request().url()).pathname, post = rt.request().method() === "POST";
  if (path === "/") return rt.fulfill({ body: html, contentType: "text/html" });
  if (path === "/api/chat") { await new Promise((r) => setTimeout(r, 1400)); return rt.fulfill({ json: { files: 2, text: LANG === "en" ? chatAnswerEn : chatAnswer } }); }
  const json = { "/api/data": post ? { ok: true } : { data: null }, "/api/ai": ai, "/api/usage": { usage: null, provider: "codex" }, "/api/notes": { jobs: [] }, "/api/app": {} }[path];
  return json ? rt.fulfill({ json }) : rt.fulfill({ status: 404, body: "" });
});
await p.goto(U); await p.waitForTimeout(1500);
await p.evaluate(() => localStorage.setItem("study-planner-chat", JSON.stringify({ state: { theme: "light" }, version: 0 })));
await p.evaluate(seed);
await p.reload(); await p.waitForTimeout(2500);
const start = Date.now();
const nav = (name) => p.getByRole("navigation", { name: T("메뉴") }).getByRole("button", { name, exact: true }).click();
await p.waitForTimeout(1800);
await p.locator(`[aria-label='${T("시험 일정 레일")}'] > div[tabindex]`).first().hover(); await p.waitForTimeout(1600);
await p.mouse.move(5, 5);
for (const n of [T("전체 일정"), T("과목"), T("공부 기록")]) { await nav(n); await p.waitForTimeout(2300); }
await p.keyboard.press("Meta+k"); await p.waitForTimeout(400);
await p.keyboard.type(LANG === "en" ? "eigen" : "고윳값", { delay: 120 }); await p.waitForTimeout(1200);
await p.keyboard.press("Escape"); await nav(T("오늘")); await p.waitForTimeout(1200);
// 과목 질문하기(⌘J): 자료를 근거로 답한다
await p.keyboard.press("Meta+j"); await p.waitForTimeout(700);
const ask = p.getByRole("textbox").last();
await ask.pressSequentially(LANG === "en" ? "Eigenvalues vs eigenvectors for the exam" : "고윳값이랑 고유벡터 차이 시험 기준으로", { delay: 70 }); await ask.press("Enter");
await p.waitForTimeout(5200);
const len = (Date.now() - start) / 1000;
await ctx.close(); await b.close();
if (errs.length) throw new Error(errs.join(" | "));
const v = `${dir}/${readdirSync(dir)[0]}`;
// 녹화는 페이지를 연 순간부터라, 둘러보기 구간만 끝에서부터 잘라 쓴다
execFileSync("ffmpeg", ["-v", "error", "-y", "-sseof", `-${len}`, "-i", v, "-vf", "fps=10,scale=880:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle", OUT]);
rmSync(dir, { recursive: true });
console.log(OUT, `${len.toFixed(1)}초`);
