import { addDays, isWeekend } from "./scheduler";
import type { Availability, Material, ProgressLog, Task } from "./types";

// ---------- 간격 반복: 틀린 문제를 1일 → 3일 → 7일 뒤에 다시 ----------
export const GAPS = [1, 3, 7];
/** 복습에서 답한 뒤 다음 상태. 3번 연속 맞히면 null(외움, 오답 노트에서 뺀다) */
export function nextReview(box: number, correct: boolean, today: string): { box: number; due: string } | null {
  if (!correct) return { box: 0, due: addDays(today, GAPS[0]) };
  const b = box + 1;
  return b >= GAPS.length ? null : { box: b, due: addDays(today, GAPS[b]) };
}

// ---------- 단원별 정답률: 퀴즈 근거 쪽이 어느 공부 항목 범위에 드는지 ----------
type Q = { answer: number; picked?: number; page?: number; source?: string };
const norm = (x: string) => x.toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[\s_\-()]/g, "");
export function chapterStats(tasks: Task[], materials: Material[], qs: Q[]) {
  const out: Record<string, { right: number; total: number }> = {};
  for (const q of qs) {
    if (q.picked === undefined || !q.page) continue;
    // 출처 파일이 있으면 그 자료의 범위만, 없으면 쪽이 맞는 첫 항목
    const src = q.source ? materials.find((m) => norm(q.source!).includes(norm(m.fileName || m.title)) || norm(m.fileName || m.title).includes(norm(q.source!))) : undefined;
    const t = tasks.find((t) => t.pages && (!src || t.pages.materialId === src.id) && q.page! >= t.pages.start && q.page! <= t.pages.end);
    if (!t) continue;
    const s = (out[t.id] ??= { right: 0, total: 0 });
    s.total++;
    if (q.picked === q.answer) s.right++;
  }
  return out;
}

// ---------- 내 공부 패턴: 실제 공부 시간이 설정과 크게 다르면 맞추자고 제안 ----------
const round = (h: number) => Math.round(h * 2) / 2;
/** 최근 14일(오늘 제외, 첫 기록 이후) 평일·주말 하루 평균. 3일 이상 본 쪽만, 설정과 30% 넘게 다를 때 제안 */
export function suggestAvailability(logs: Pick<ProgressLog, "date" | "hoursSpent">[], a: Availability, today: string) {
  const first = logs.map((l) => l.date).sort()[0];
  if (!first) return null;
  const by = { wd: [] as number[], we: [] as number[] };
  for (let i = 1; i <= 14; i++) {
    const d = addDays(today, -i);
    if (d < first || a.overrides[d]) continue; // 따로 정한 날은 평소와 달라서 뺀다
    const h = logs.filter((l) => l.date === d).reduce((s, l) => s + l.hoursSpent, 0);
    (isWeekend(d) ? by.we : by.wd).push(h);
  }
  const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
  const out: { weekday?: number; weekend?: number; avgWeekday?: number; avgWeekend?: number } = {};
  if (by.wd.length >= 3) { const m = avg(by.wd); out.avgWeekday = m; if (Math.abs(m - a.weekday) > a.weekday * 0.3) out.weekday = Math.max(0.5, round(m)); }
  if (by.we.length >= 3) { const m = avg(by.we); out.avgWeekend = m; if (Math.abs(m - a.weekend) > a.weekend * 0.3) out.weekend = Math.max(0.5, round(m)); }
  return out.weekday != null || out.weekend != null ? out : null;
}

// ---------- 모의고사 범위: 공부한 곳까지만 내도록 ----------
export type MockRange = { id: string; title: string; studied: boolean; doc?: string; from?: number; to?: number; end?: number; partial: boolean }; // to: 낼 범위의 끝, end: 항목의 원래 끝
/**
 * 범위 후보는 과목의 개념 항목(또는 쪽 범위가 있는 항목). 없으면 모든 항목.
 * 진행 중인 항목은 '본 쪽까지'로 줄인다 (본 쪽 기록이 없으면 진행률로 어림).
 */
export function mockRanges(tasks: Task[], logs: Pick<ProgressLog, "taskId" | "hoursSpent" | "pageReached">[], materials: Material[], subjectId: string): MockRange[] {
  const mine = tasks.filter((t) => t.subjectId === subjectId).sort((a, b) => a.order - b.order);
  const content = mine.filter((t) => t.kind === "study" || t.pages);
  return (content.length ? content : mine).map((t) => {
    const own = logs.filter((l) => l.taskId === t.id);
    const studied = t.doneFraction > 0 || own.some((l) => l.hoursSpent > 0);
    const m = t.pages && materials.find((x) => x.id === t.pages!.materialId);
    let from: number | undefined, to: number | undefined, partial = false;
    if (t.pages) {
      from = t.pages.start; to = t.pages.end;
      if (studied && t.doneFraction < 1) {
        const reached = own.filter((l) => l.pageReached != null).map((l) => l.pageReached!);
        const r = Math.max(t.pages.start, reached.length ? Math.max(...reached) : t.pages.start + Math.round(t.doneFraction * (t.pages.end - t.pages.start + 1)) - 1);
        if (r < t.pages.end) { to = r; partial = true; }
      }
    }
    return { id: t.id, title: t.title, studied, doc: m ? m.fileName || m.title : undefined, from, to, end: t.pages?.end, partial };
  });
}
/** 고른 범위를 Claude에게 줄 말로 */
export const rangeText = (r: MockRange) => (r.from != null ? `${r.title} (${r.doc ?? "자료"} p.${r.from}~${r.to}${r.partial ? ", 여기까지만 공부함" : ""})` : r.title);
