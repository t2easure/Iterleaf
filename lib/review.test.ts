import { describe, expect, it } from "vitest";
import { chapterStats, nextReview, suggestAvailability } from "./review";
import type { Material, Task } from "./types";

describe("nextReview", () => {
  it("틀리면 내일", () => expect(nextReview(2, false, "2026-12-03")).toEqual({ box: 0, due: "2026-12-04" }));
  it("맞히면 3일 → 7일", () => { expect(nextReview(0, true, "2026-12-03")).toEqual({ box: 1, due: "2026-12-06" }); expect(nextReview(1, true, "2026-12-03")).toEqual({ box: 2, due: "2026-12-10" }); });
  it("세 번째 맞히면 외움(null)", () => expect(nextReview(2, true, "2026-12-03")).toBeNull());
});
describe("chapterStats", () => {
  const mats = [{ id: "M", fileName: "데베필기본.pdf", title: "데베 필기본" }, { id: "N", fileName: "다른.pdf", title: "다른" }] as Material[];
  const tasks = [{ id: "a", pages: { materialId: "M", start: 9, end: 19 } }, { id: "b", pages: { materialId: "M", start: 20, end: 30 } }, { id: "c", pages: { materialId: "N", start: 9, end: 19 } }] as Task[];
  it("쪽과 출처로 항목에 모음", () => expect(chapterStats(tasks, mats, [
    { answer: 0, picked: 0, page: 12, source: "데베필기본.pdf" }, { answer: 0, picked: 1, page: 25, source: "데베필기본.pdf" },
    { answer: 1, picked: 1, page: 12, source: "다른.pdf" }, { answer: 0, page: 12 }, { answer: 0, picked: 0, page: 99 },
  ])).toEqual({ a: { right: 1, total: 1 }, b: { right: 0, total: 1 }, c: { right: 1, total: 1 } }));
});
describe("suggestAvailability", () => {
  const a = { weekday: 3.5, weekend: 8, overrides: {} };
  const logs = ["2026-11-30", "2026-12-01", "2026-12-02"].map((date) => ({ date, hoursSpent: 2 })); // 월~수 2시간씩
  it("평일 실제 2시간이면 2시간으로 제안", () => expect(suggestAvailability(logs, a, "2026-12-03")).toMatchObject({ weekday: 2 }));
  it("비슷하면 제안 없음", () => expect(suggestAvailability(logs.map((l) => ({ ...l, hoursSpent: 3.5 })), a, "2026-12-03")).toBeNull());
  it("본 날이 3일 미만이면 제안 없음", () => expect(suggestAvailability(logs.slice(1), a, "2026-12-03")).toBeNull());
});
