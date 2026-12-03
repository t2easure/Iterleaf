// README 캡처(docs/screenshots) 다시 찍기: 가상 예시 데이터로, 저장·AI는 가짜 응답. 화면을 바꾸면 이걸로 다시 찍는다.
// 쓰는 법: 앱을 PORT=3005로 띄우고  npx -y -p playwright-core node scripts/readme/shots.mjs <출력폴더> light|night  (맨 위 움직이는 미리보기는 tour.mjs)
// README 캡처: 가상의 예시 데이터로 (실제 데이터 없음, 저장·AI는 가짜 응답)
import { chromium } from "playwright-core";
import { seed } from "./seed.mjs";
const U = "http://127.0.0.1:3005/", OUT = process.argv[2], theme = process.argv[3] || "light";
const r = []; const check = (n, ok, x = "") => r.push(`${ok ? "✓" : "✗"} ${n}${x ? " — " + x : ""}`);
const b = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("dialog", (d) => d.dismiss());
let ai = { provider: "codex", model: { claude: "claude-opus-5-5", codex: "" }, effort: { notes: "high", other: "medium" }, claude: { installed: false, loggedIn: false }, codex: { installed: true, loggedIn: false }, login: null };
await p.route((u) => u.pathname === "/api/data", (rt) => rt.request().method() === "POST" ? rt.fulfill({ json: { ok: true } }) : rt.fulfill({ json: { data: null } }));
await p.route("**/api/usage", (rt) => rt.fulfill({ json: { usage: null, provider: "codex" } }));
let aiPosts = [];
await p.route("**/api/ai", (rt) => {
  if (rt.request().method() === "POST") { const j = JSON.parse(rt.request().postData()); aiPosts.push(j.action); if (j.action === "login") ai = { ...ai, login: { provider: "codex", url: "https://auth.openai.com/example" } }; return rt.fulfill({ json: { started: true, ok: true } }); }
  return rt.fulfill({ json: ai });
});
const ago = (s) => new Date(Date.now() - s * 1000).toISOString();
await p.route("**/api/chat", async (rt) => { await new Promise((r) => setTimeout(r, 600)); rt.fulfill({ json: { files: 2, text: "**고윳값(eigenvalue)**은 행렬 A를 곱해도 방향이 바뀌지 않는 벡터 v에 대해 Av = λv를 만족하는 λ예요.\n\n- 구하는 법: **det(A − λI) = 0** (특성방정식)을 풀어요 (선대 Ch5 강의자료 p.4)\n- 대각화: 서로 다른 고윳값이 n개면 A = PDP⁻¹로 쓸 수 있어요 (선대 Ch5 강의자료 p.11)\n\n| 구분 | 고윳값 | 고유벡터 |\n|---|---|---|\n| 뜻 | 늘어나는 배수 λ | 방향이 그대로인 v |\n| 구하는 식 | det(A − λI) = 0 | (A − λI)v = 0 |\n\n시험에는 2×2 행렬로 직접 구하는 문제가 자주 나와요." } }); });
await p.route("**/api/notes**", (rt) => rt.fulfill({ json: { jobs: [
  { id: "n1", subjectId: "la", shortName: "선대", title: "선형대수 중간 정리본", createdAt: ago(380), status: "running", sources: ["ch4.pdf", "ch5.pdf", "전사본-11-26 수업.txt"], progress: { bytes: 54 * 1024, at: ago(3) } }] } }));

// 1) 처음 연 화면: 환영 안내 + AI 연결
await p.goto(U); await p.waitForTimeout(2500);
await p.evaluate((theme) => { localStorage.setItem("study-planner-chat", JSON.stringify({ state: { theme }, version: 0 })); }, theme);
await p.reload(); await p.waitForTimeout(2500);
const t0 = await p.locator("main").innerText();
check("처음: 환영 안내", t0.includes("환영해요") && t0.includes("AI 연결하기") && t0.includes("ChatGPT 계정 연결"));
await p.getByRole("button", { name: "ChatGPT 계정 연결" }).first().click(); await p.waitForTimeout(3600);
check("연결 누르면 로그인 안내", (await p.locator("main").innerText()).includes("브라우저에서 로그인하는 중") && aiPosts.includes("login"));
await p.screenshot({ path: `${OUT}/welcome-${theme}.png` });
ai = { ...ai, login: null, codex: { installed: true, loggedIn: true } };
await p.reload(); await p.waitForTimeout(2500);
check("연결되면 1단계 완료, 예시 안내", (await p.locator("main").innerText()).includes("예시 고치러 가기"));

// 2) 예시 데이터 넣기
await p.evaluate(seed);
await p.reload(); await p.waitForTimeout(3000);
const nav = p.getByRole("navigation", { name: "메뉴" });
check("예시 데이터: 환영 안내 사라짐", !(await p.locator("main").innerText()).includes("환영해요"));
await p.screenshot({ path: `${OUT}/today-${theme}.png` });
const pin = p.locator("[aria-label='시험 일정 레일'] > div[tabindex]").first(); await pin.hover(); await p.waitForTimeout(500);
await p.screenshot({ path: `${OUT}/rail-${theme}.png`, clip: { x: 228, y: 0, width: 1212, height: 640 } });
await p.mouse.move(5, 5);
for (const [name, f] of [["전체 일정", "plan"], ["공부 기록", "records"], ["과목", "subjects"]]) { await nav.getByRole("button", { name, exact: true }).click(); await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/${f}-${theme}.png` }); }
// 과목 질문하기 (⌘J): 자료 근거와 함께 답한다
await p.keyboard.press("Meta+j"); await p.waitForTimeout(800);
const ask = p.getByRole("textbox").last();
await ask.fill("고윳값이랑 고유벡터 차이를 시험 기준으로 설명해줘"); await ask.press("Enter"); await p.waitForTimeout(2500);
await p.screenshot({ path: `${OUT}/chat-${theme}.png` });
await p.keyboard.press("Meta+j"); await p.waitForTimeout(500);
await p.getByRole("button", { name: "정리본 만들기" }).first().click(); await p.waitForTimeout(1500);
await p.screenshot({ path: `${OUT}/notes-${theme}.png` });
await p.getByRole("button", { name: "닫기" }).first().click(); await p.waitForTimeout(400);
await nav.getByRole("button", { name: "설정", exact: true }).click(); await p.waitForTimeout(1500);
check("설정: AI 연결", (await p.locator("main").innerText()).includes("AI 연결"));
await p.screenshot({ path: `${OUT}/settings-${theme}.png`, clip: { x: 228, y: 0, width: 1212, height: 560 } });
check("콘솔 오류 없음", errs.length === 0, errs.join(" | ").slice(0, 300));
await b.close(); console.log(r.join("\n"));
