import { applyChanges, applyPlanChanges, applySubjectChanges, buildPrompt, parseChanges, progressLogs, splitReply, type Change } from "./llm";
import type { Schedule } from "./scheduler";
import { useSide, type PlanMsg } from "./side";
import { uid, useStore } from "./store";
import { syncFiles } from "./sync";
import { t as tr } from "./i18n";

// 계획 조정 대화. 요청은 창과 따로 돈다: 창을 닫거나 바깥을 눌러도 답은 저장소에 쌓이고, 다시 열면 그대로 보인다.
const push = (m: PlanMsg) => useSide.setState((s) => ({ planChat: [...s.planChat, m] }));
const now = () => new Date().toISOString();

/** Claude에게 보낼 전체 내용: 지금 상태 + 지금까지의 대화 */
export function planPrompt(ctx: { today: string; schedule: Schedule }) {
  const st = useStore.getState();
  const chat = useSide.getState().planChat.filter((m) => !m.error).slice(-12).map(({ role, text }) => ({ role, text }));
  return buildPrompt({ today: ctx.today, subjects: st.subjects, tasks: st.tasks, availability: st.availability, logs: st.logs, schedule: ctx.schedule, materials: st.materials, memo: "", chat });
}

/** 내 말을 대화에 넣는다 (복사·붙여넣기로 쓸 때도 같은 대화에 쌓는다) */
export const sayPlan = (text: string) => push({ role: "user", text: text.trim(), at: now() });
/** Claude 답을 대화에 넣는다 */
export function answerPlan(text: string) {
  push({ role: "assistant", text: text.trim(), at: now() });
  if (!useSide.getState().planOpen) useSide.setState({ planUnread: true });
}

/** 이 Mac의 Claude에게 바로 묻는다 */
export async function askPlan(text: string, ctx: { today: string; schedule: Schedule }) {
  if (useSide.getState().planBusy || !text.trim()) return;
  sayPlan(text);
  useSide.setState({ planBusy: Date.now() });
  try {
    await syncFiles(); // 자료 사본이 이 Mac 폴더에 있어야 Claude가 읽는다
    const st = useStore.getState();
    const short = (id: string) => st.subjects.find((s) => s.id === id)?.shortName ?? "";
    const materials = st.materials.filter((m) => m.type === "file").map((m) => ({ id: m.id, name: `${short(m.subjectId)}__${m.fileName || `${m.title}.pdf`}` }));
    const r = await fetch("/api/claude", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: planPrompt(ctx), materials }) });
    const j = await r.json();
    if (!r.ok || !String(j.text ?? "").trim()) throw new Error(j.error || tr("빈 답"));
    answerPlan(j.text);
  } catch (e) {
    push({ role: "assistant", text: tr("답을 받지 못했어요. ({e})", { e: e instanceof Error ? e.message : String(e) }), at: now(), error: true });
    if (!useSide.getState().planOpen) useSide.setState({ planUnread: true });
  } finally {
    useSide.setState({ planBusy: null });
  }
}

/**
 * 지시사항을 받아 AI가 계획을 다시 짠다 (되묻지 않고 한 번에). 제안은 모두 적용하고, 날짜 배치는 처음부터 다시 계산한다.
 * 되돌리기로 한 번에 원래대로 돌아갈 수 있다. 바꿀 게 없으면 AI의 설명을 돌려준다.
 */
export async function replanAI(instruction: string, ctx: { today: string; schedule: Schedule }): Promise<{ applied: number; prose: string }> {
  await syncFiles();
  const st = useStore.getState();
  const base = buildPrompt({ today: ctx.today, subjects: st.subjects, tasks: st.tasks, availability: st.availability, logs: st.logs, schedule: ctx.schedule, materials: st.materials, memo: "", oneShot: true });
  const prompt = [base, "", "## 다시 짜기 지시 (가장 우선)",
    "나는 지금 일정을 처음부터 다시 짜고 싶어. 아래 지시를 그대로 반영해서, 바꿀 예상 시간·순서·쪼개기·날짜 지정(pin)·공부 가능 시간(hours)·시험 날짜(exam)를 한 번에 JSON으로 줘. 진도는 바꾸지 마. 지시에 시험 날짜가 나오면 반드시 exam으로 바꿔.",
    instruction.trim() ? `"""\n${instruction.trim()}\n"""` : "(지시 없음: 시험까지 남은 공부가 무리 없이 끝나도록, 경고가 뜬 부분 위주로 다듬어 줘.)",
  ].join("\n");
  const short = (id: string) => st.subjects.find((s) => s.id === id)?.shortName ?? "";
  const materials = st.materials.filter((m) => m.type === "file").map((m) => ({ id: m.id, name: `${short(m.subjectId)}__${m.fileName || `${m.title}.pdf`}` }));
  const r = await fetch("/api/claude", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt, materials }) });
  const j = await r.json();
  if (!r.ok || !String(j.text ?? "").trim()) throw new Error(j.error || tr("답을 받지 못했어요."));
  const text = String(j.text);
  const prose = splitReply(text).prose.trim();
  let changes: Change[] = [];
  try { changes = parseChanges(text, st.tasks, st.subjects).changes.filter((c) => c.op !== "progress"); } catch { /* 바꿀 게 없다는 답 */ }
  if (!changes.length) return { applied: 0, prose };
  const cur = useStore.getState();
  const next = applyChanges(cur.tasks, changes, () => uid());
  const newLogs = progressLogs(cur.tasks, changes, ctx.today, () => uid());
  const plan = applyPlanChanges(cur.pins, cur.availability, next, changes, [...cur.logs, ...newLogs]);
  cur.commit(tr("일정을 다시 짰어요"), { subjects: applySubjectChanges(cur.subjects, changes), tasks: next, logs: [...cur.logs, ...newLogs], pins: plan.pins, availability: plan.availability });
  useStore.getState().savePlan(undefined); // 날짜 배치는 처음부터 다시
  return { applied: changes.length, prose };
}
