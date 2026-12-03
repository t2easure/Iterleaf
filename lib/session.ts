import type { Material, ProgressLog, Task } from "./types";

/** 공부 항목의 자료: 쪽 범위로 연결된 자료 → 항목에 연결된 첫 자료 */
export function materialFor(task: Task, materials: Material[]) {
  return (task.pages && materials.find((m) => m.id === task.pages!.materialId)) || materials.find((m) => m.type === "file" && m.linkedTaskIds.includes(task.id));
}

/** 이어서 볼 쪽: 지난 기록의 '어디까지 봤어요'에서 이어 (없으면 범위 첫 쪽). except는 계산에서 뺄 기록 */
export function resumePage(task: Task, logs: Pick<ProgressLog, "id" | "taskId" | "pageReached">[], except?: string) {
  if (!task.pages) return undefined;
  const reached = logs.filter((l) => l.taskId === task.id && l.id !== except && l.pageReached != null).map((l) => l.pageReached!);
  if (!reached.length) return task.pages.start;
  return Math.min(task.pages.end, Math.max(task.pages.start, Math.max(...reached)));
}

type QuizMsg = { quiz?: { answer: number; picked?: number }[] };
/**
 * 시험 준비도(0~1): 공부 진행률에 퀴즈 정답률을 섞는다.
 * 답한 문제가 3개 미만이면 진행률만 쓴다. 최근 답한 20문제 기준.
 */
export function readiness(subjectId: string, tasks: Task[], chats: Record<string, QuizMsg[]>) {
  const list = tasks.filter((t) => t.subjectId === subjectId);
  const est = list.reduce((a, t) => a + t.estHours, 0);
  const progress = est ? list.reduce((a, t) => a + t.estHours * t.doneFraction, 0) / est : 0;
  const answered = (chats[subjectId] ?? []).flatMap((m) => m.quiz ?? []).filter((q) => q.picked !== undefined).slice(-20);
  const acc = answered.length >= 3 ? answered.filter((q) => q.picked === q.answer).length / answered.length : null;
  return { progress, acc, answered: answered.length, score: acc == null ? progress : 0.65 * progress + 0.35 * acc };
}

/** 약한 곳 복습 추가 시간(과목별, 시간): 아직 못 맞힌 오답 2개당 30분 + 메모 3개당 30분, 과목당 최대 2시간 */
export function extraReview(wrong: { subjectId: string }[], memos: { subjectId: string }[]) {
  const out: Record<string, number> = {};
  const ids = new Set([...wrong.map((w) => w.subjectId), ...memos.map((m) => m.subjectId)]);
  for (const id of ids) {
    const w = wrong.filter((x) => x.subjectId === id).length, m = memos.filter((x) => x.subjectId === id).length;
    const h = Math.min(2, 0.5 * Math.ceil(w / 2) + 0.5 * Math.floor(m / 3));
    if (h > 0) out[id] = h;
  }
  return out;
}
