import { describe, expect, it } from "vitest";
import { seoulToday } from "./scheduler";

const kst = (s: string) => Date.parse(s + "+09:00");
describe("seoulToday: 새벽 5시 전은 전날", () => {
  it("12/4 04:59 → 12/3", () => expect(seoulToday(kst("2026-12-04T04:59:00"))).toBe("2026-12-03"));
  it("12/4 05:00 → 12/4", () => expect(seoulToday(kst("2026-12-04T05:00:00"))).toBe("2026-12-04"));
  it("12/3 23:30 → 12/3", () => expect(seoulToday(kst("2026-12-03T23:30:00"))).toBe("2026-12-03"));
  it("월 경계 12/1 02:00 → 11/30", () => expect(seoulToday(kst("2026-12-01T02:00:00"))).toBe("2026-11-30"));
});
