// README 첫 화면용: 알림 없는 오늘 화면을 맥 창 테두리에 넣고, 아이보리 바탕 위에 은은한 그림자로 띄운다
import { chromium } from "playwright-core";
const shot = process.argv[2], out = process.argv[3];
const b = await chromium.launch({ channel: "chrome", headless: true });
const p = await b.newPage({ viewport: { width: 1600, height: 1060 }, deviceScaleFactor: 2 });
await p.goto("file://" + shot.replace(/[^/]+$/, "") + "hero-frame.html");
await p.waitForTimeout(600);
await p.locator("#stage").screenshot({ path: out });
await b.close();
