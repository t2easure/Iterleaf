import { buildSchedule, type ScheduleInput } from "./scheduler";
import type { Availability } from "./types";

/** 만약에: 오늘 쉬기, 평일·주말 하루 시간 더하기/빼기, 공부 속도(1 = 예상대로, 0.8 = 20% 느림) */
export type WhatIf = { restToday: boolean; weekday: number; weekend: number; speed: number };
export const NO_CHANGE: WhatIf = { restToday: false, weekday: 0, weekend: 0, speed: 1 };

/** 조건을 반영한 가용 시간 (속도는 가정이라 여기엔 없다) */
export function availabilityWith(a: Availability, w: WhatIf, today: string): Availability {
  const overrides = { ...a.overrides };
  if (w.restToday) overrides[today] = { hours: 0, note: overrides[today]?.note ?? "" };
  return { weekday: Math.max(0, a.weekday + w.weekday), weekend: Math.max(0, a.weekend + w.weekend), overrides };
}

export type Outcome = { short: Record<string, number>; totalShort: number; spare: number };

/** 저장된 일정과 상관없이 처음부터 짠 결과의 과목별 부족 시간과 남는 시간 */
function outcome(input: ScheduleInput): Outcome {
  const s = buildSchedule({ ...input, baseline: undefined, locked: false });
  const short: Record<string, number> = {};
  for (const x of s.shortages) short[x.subjectId] = (short[x.subjectId] ?? 0) + x.hours;
  return { short, totalShort: s.shortages.reduce((a, x) => a + x.hours, 0), spare: s.days.reduce((a, d) => a + d.idle, 0) };
}

/** 지금 조건과 만약의 조건을 같은 방식으로 짜서 비교한다 */
export function simulate(input: ScheduleInput, w: WhatIf): { now: Outcome; then: Outcome } {
  const tasks = w.speed === 1 ? input.tasks : input.tasks.map((t) => ({ ...t, estHours: t.estHours / w.speed }));
  return { now: outcome(input), then: outcome({ ...input, tasks, availability: availabilityWith(input.availability, w, input.today) }) };
}
