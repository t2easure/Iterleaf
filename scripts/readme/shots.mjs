// README 캡처(docs/screenshots) 다시 찍기: 가상 예시 데이터로, 저장·AI는 가짜 응답. 화면을 바꾸면 이걸로 다시 찍는다.
// 쓰는 법: 앱을 PORT=3005로 띄우고  npx -y -p playwright-core node scripts/readme/shots.mjs <출력폴더> light|night  (첫 화면 이미지는 그 폴더에 hero-frame.html 을 두고 hero.mjs)
// README 캡처: 가상의 예시 데이터로 (실제 데이터 없음, 저장·AI는 가짜 응답)
import { chromium } from "playwright-core";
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
const D = (n) => { const d = new Date(Date.now() - 5 * 3600e3 + n * 864e5); return d.toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }); };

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
await p.evaluate(({ D }) => {
  const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3 + n * 864e5); return d.toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }); };
  const subjects = [
    { id: "la", name: "선형대수", shortName: "선대", examDate: day(5), color: "#cf7a6d" },
    { id: "ds", name: "자료구조", shortName: "자구", examDate: day(7), color: "#6d8ec3" },
    { id: "ec", name: "경제학원론", shortName: "경제", examDate: day(10), color: "#5f9e85" },
    { id: "ch", name: "일반화학", shortName: "일화", examDate: day(13), color: "#cfa258" },
  ];
  const T = { la: [["Ch4 벡터공간", 3, "study", 1], ["Ch5 고윳값·대각화", 3.5, "study", .6], ["행렬식 계산 연습", 2, "practice", .3], ["기출 풀이", 3, "practice", 0], ["최종 복습", 2, "review", 0]],
    ds: [["스택·큐", 1.5, "study", 1], ["트리·힙", 3, "study", .5], ["그래프 탐색", 3, "study", 0], ["정렬 알고리즘", 2.5, "study", 0], ["코딩 문제 연습", 3, "practice", 0], ["최종 복습", 2, "review", 0]],
    ec: [["수요와 공급", 2, "study", .4], ["시장 실패", 2.5, "study", 0], ["거시 지표", 2, "study", 0], ["그래프 문제", 2, "practice", 0], ["최종 복습", 1.5, "review", 0]],
    ch: [["원자 구조", 2, "study", 0], ["화학 결합", 3, "study", 0], ["열화학", 2.5, "study", 0], ["계산 문제", 2.5, "practice", 0], ["최종 복습", 1.5, "review", 0]] };
  const tasks = Object.entries(T).flatMap(([sid, l]) => l.map(([title, estHours, kind, doneFraction], i) => ({ id: `${sid}-${i}`, subjectId: sid, title, estHours, kind, order: i, doneFraction })));
  const logs = [], L = [[-6, "la-0", 2.5, .8], [-5, "la-0", 1, .2], [-5, "ds-0", 1.5, 1], [-4, "la-1", 2, .35], [-3, "ds-1", 1.5, .3], [-3, "ec-0", 1, .25], [-2, "la-1", 1.5, .25], [-2, "la-2", .5, .3], [-1, "ds-1", 1, .2], [-1, "ec-0", .5, .15], [0, "la-1", 1, 0]];
  L.forEach(([n, taskId, hoursSpent, fractionDelta], i) => logs.push({ id: "l" + i, date: day(n), taskId, hoursSpent, fractionDelta }));
  const materials = [["선대 Ch4 강의자료", "la"], ["선대 Ch5 강의자료", "la"], ["자구 트리 슬라이드", "ds"]].map(([title, subjectId], i) => ({ id: "m" + i, subjectId, title, type: "file", fileName: title + ".pdf", mimeType: "application/pdf", size: 2.1e6, addedAt: day(-3), linkedTaskIds: [] }));
  localStorage.setItem("study-planner", JSON.stringify({ state: { subjects, tasks, availability: { weekday: 4, weekend: 7, overrides: {} }, logs, materials, pins: [], memo: "", appliedAnswers: [], timer: null, pendingRecord: null }, version: 5 }));
  localStorage.setItem("study-planner-brief-seen", day(0));
  const c = JSON.parse(localStorage.getItem("study-planner-chat")); c.state.daily = { date: day(0), reviews: 2, quiz: 3 }; localStorage.setItem("study-planner-chat", JSON.stringify(c));
}, { D: null });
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
