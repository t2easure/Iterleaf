import { describe, expect, it } from "vitest";
import { simulate, NO_CHANGE, availabilityWith } from "./whatif";
import type { ScheduleInput } from "./scheduler";
import { seedAvailability, seedPins, seedSubjects, seedTasks } from "./seed";

const today = "2026-12-02";
const base: ScheduleInput = { subjects: seedSubjects, tasks: seedTasks, availability: seedAvailability, logs: [], pins: seedPins, today };

describe("만약에 일정", () => {
  it("바꾼 게 없으면 결과도 같다", () => {
    const r = simulate(base, NO_CHANGE);
    expect(r.then).toEqual(r.now);
  });
  it("오늘 쉬면 남는 시간이 줄거나 부족이 늘고, 시간을 늘리면 부족이 줄어든다", () => {
    const r = simulate(base, { ...NO_CHANGE, restToday: true });
    expect(r.then.spare - r.then.totalShort).toBeLessThan(r.now.spare - r.now.totalShort);
    const slow = simulate(base, { ...NO_CHANGE, speed: 0.6 });
    const more = simulate({ ...base, tasks: base.tasks.map((t) => ({ ...t, estHours: t.estHours / 0.6 })) }, { ...NO_CHANGE, weekday: 3, weekend: 3 });
    expect(slow.then.totalShort).toBeGreaterThan(0);
    expect(more.then.totalShort).toBeLessThan(slow.then.totalShort);
  });
  it("오늘 쉬기는 오늘 칸만 0시간으로 바꾸고 시간은 음수가 되지 않는다", () => {
    const a = availabilityWith({ weekday: 1, weekend: 2, overrides: {} }, { restToday: true, weekday: -3, weekend: 1, speed: 1 }, today);
    expect(a).toEqual({ weekday: 0, weekend: 3, overrides: { [today]: { hours: 0, note: "" } } });
  });
});
