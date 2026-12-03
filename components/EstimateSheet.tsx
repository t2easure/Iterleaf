"use client";
import { useEffect, useState } from "react";
import { BrandLoader } from "./States";
import { useAIName } from "@/lib/aiClient";
import { loadBlob } from "@/lib/files";
import { canMakeNotes } from "@/lib/notes";
import { orderedTasks } from "@/lib/scheduler";
import { uid, useStore } from "@/lib/store";
import { fmtH, KIND } from "@/lib/format";
import { paceLine, paceRows, paceSum, paceText } from "@/lib/pace";
import type { Subject, Task } from "@/lib/types";
import { Icon, Sheet, ui } from "./ui";

type Est = { taskId?: string; title?: string; kind?: Task["kind"]; doc: string; start: number; end: number; estHours: number; difficulty?: string; reason?: string };
const half = (h: number) => Math.max(0.5, Math.round(h * 2) / 2);
/** 서버가 올린 파일에 붙이는 이름과 같은 규칙 (docN + 원래 확장자) */
const extOf = (name: string) => /\.[^./\\]*$/.exec(name)?.[0] || ".pdf";
const DIFF: Record<string, string> = { 쉬움: "bg-[#e6f2ea] text-[#24603f]", 보통: "bg-neutral-100 text-neutral-600", 어려움: "bg-[#fbebe7] text-[#a8402c]" };

/** 자료함 문서 기준으로 공부 항목의 쪽 범위·예상 시간 정하기 */
export default function EstimateSheet({ subject, onClose }: { subject: Subject; onClose: () => void }) {
  const { materials, tasks, logs, commit } = useStore();
  const docs = materials.filter((m) => m.subjectId === subject.id && m.type === "file");
  const list = orderedTasks(tasks, subject.id);
  const [busy, setBusy] = useState(false);
  const [since, setSince] = useState(0);
  const ai = useAIName((s) => s.name);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<{ tasks: Est[]; missing: Est[]; docIds: string[] } | null>(null);
  const [on, setOn] = useState<boolean[]>([]);
  // 읽을 자료: 기본은 전부, 필요한 것만 골라서 계산할 수 있다
  const [use, setUse] = useState<string[]>(() => docs.map((m) => m.id));
  const chosenDocs = docs.filter((m) => use.includes(m.id));
  // 내 속도: 이미 한 공부의 실제 기록에서 (lib/pace.ts)
  const pace = paceRows(tasks, logs);
  const mine = paceSum(pace.filter((r) => r.subjectId === subject.id)), overall = paceSum(pace);
  const rowOf = (id?: string) => pace.find((r) => r.taskId === id);
  /** 적용할 시간: 끝낸 항목은 실제 기록으로 구한 값(있으면)을 그대로 쓴다. 그래야 일정의 속도 보정과 겹치지 않는다 */
  const hoursOf = (e: Est) => { const r = rowOf(e.taskId); return half(r?.state === "done" && r.impliedTotal != null ? r.impliedTotal : e.estHours); };

  async function run() {
    setBusy(true);
    setSince(Date.now());
    setErr("");
    try {
      const fd = new FormData();
      fd.set("subjectName", subject.name);
      fd.set("tasks", JSON.stringify(list.map((t) => ({ taskId: t.id, title: t.title, kind: t.kind, 현재예상: t.estHours, 완료율: Math.round(t.doneFraction * 100) }))));
      const ids: string[] = [], names: string[] = [];
      for (const m of chosenDocs) {
        const b = await loadBlob(m.id);
        const fileName = m.fileName ?? `${m.title}.pdf`;
        if (b) { fd.append("files", new File([b], fileName, { type: m.mimeType })); ids.push(m.id); names.push(`doc${ids.length}${extOf(fileName)}`); }
      }
      // 이미 한 공부의 실제 시간·진도·쪽당 속도 (이 과목 자세히 + 전체 요약)
      fd.set("history", paceText({ subjectId: subject.id, tasks: [...list, ...tasks.filter((t) => t.subjectId !== subject.id)], logs, docName: (id) => names[ids.indexOf(id)] }));
      const r = await fetch("/api/estimate", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      const t: Est[] = (j.tasks ?? []).filter((x: Est) => list.some((y) => y.id === x.taskId) && x.end >= x.start && x.estHours > 0);
      const mi: Est[] = (j.missing ?? []).filter((x: Est) => x.title && x.end >= x.start && x.estHours > 0);
      setRes({ tasks: t, missing: mi, docIds: ids });
      setOn([...t.map(() => true), ...mi.map(() => false)]);
    } catch (e) {
      setErr((e as Error).message || "계산하지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  const docId = (doc: string) => res?.docIds[+doc.replace(/\D/g, "") - 1];
  const docTitle = (doc: string) => materials.find((m) => m.id === docId(doc))?.title ?? doc;
  const all = res ? [...res.tasks, ...res.missing] : [];

  function apply() {
    if (!res) return;
    let next = [...tasks];
    let order = (list.at(-1)?.order ?? -1) + 1;
    all.forEach((e, i) => {
      if (!on[i] || !docId(e.doc)) return;
      const pages = { materialId: docId(e.doc)!, start: e.start, end: e.end };
      if (e.taskId) next = next.map((t) => (t.id === e.taskId ? { ...t, estHours: hoursOf(e), pages } : t));
      else next.push({ id: uid(), subjectId: subject.id, title: e.title!, kind: (["study", "practice", "review"].includes(e.kind ?? "") ? e.kind : "study") as Task["kind"], estHours: half(e.estHours), order: order++, doneFraction: 0, pages });
    });
    commit("자료 기준으로 예상 시간을 맞췄어요", { tasks: next });
    onClose();
  }

  return (
    <Sheet title="자료로 시간 계산" onClose={onClose}>
      {!canMakeNotes() ? <p className="text-sm">이 Mac에서 서버로 연 앱(localhost)에서만 쓸 수 있어요.</p> : !res ? (
        <div className="space-y-3 text-sm">
          <p className="text-neutral-700">고른 자료를 {ai}가 끝까지 읽고, 공부 항목마다 볼 쪽 범위와 예상 시간을 정해요. 자료의 분량·난이도에 내 실제 속도를 곱해서 계산하고, 이후 진행률은 "어디까지 봤는지"로 계산돼요.</p>
          <div className="rounded-xl bg-surface px-3.5 py-3 text-[13px] leading-relaxed text-neutral-700">
            <p className="font-semibold text-neutral-900">내 속도</p>
            {mine.tasks ? <p>이 과목: {paceLine(mine)}</p> : <p>이 과목은 아직 속도를 알 수 있는 기록이 없어요.</p>}
            {overall.tasks > mine.tasks ? <p>전체 과목: {paceLine(overall)}</p> : !overall.tasks ? <p>기록이 쌓이기 전이라 일반적인 속도로 계산해요. 타이머로 공부하고 진도를 남기면 다음 계산부터 반영돼요.</p> : null}
            {pace.some((r) => r.subjectId === subject.id && r.state === "done" && r.impliedTotal != null) && <p className="mt-1 text-neutral-500">끝낸 항목은 실제로 걸린 시간으로 맞춰요.</p>}
          </div>
          {!docs.length && <p className="text-red-700">자료함에 문서를 먼저 올려 주세요.</p>}
          {docs.length > 0 && (
            <div className="rounded-xl bg-surface px-2 py-2" role="group" aria-label="읽을 자료">
              <div className="mb-1 flex items-center px-1.5">
                <p className="text-[13px] font-semibold text-neutral-900">읽을 자료</p>
                <span className="ml-1.5 text-[12px] text-neutral-500">{chosenDocs.length}/{docs.length}개</span>
                <button className="ml-auto text-[12.5px] font-medium text-accent" onClick={() => setUse(use.length === docs.length ? [] : docs.map((m) => m.id))}>{use.length === docs.length ? "전체 해제" : "전체 선택"}</button>
              </div>
              <ul className="max-h-40 space-y-0.5 overflow-y-auto">
                {docs.map((m) => {
                  const sel = use.includes(m.id);
                  return (
                    <li key={m.id}>
                      <button role="checkbox" aria-checked={sel} disabled={busy} onClick={() => setUse(sel ? use.filter((x) => x !== m.id) : [...use, m.id])}
                        className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left text-[13.5px] transition-colors hover:bg-paper">
                        <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-[5px] transition-colors ${sel ? "bg-accent text-white" : "shadow-[inset_0_0_0_1.5px_var(--color-neutral-300)]"}`}>{sel && <Icon name="check" className="h-3 w-3" />}</span>
                        <span className={`min-w-0 flex-1 truncate ${sel ? "font-medium" : "text-neutral-500"}`}>{m.title}</span>
                        {m.noteId && <span className="shrink-0 rounded-md bg-neutral-100 px-1.5 py-px text-[11.5px] text-neutral-500">정리본</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {busy ? <Reading docs={chosenDocs.map((m) => m.title)} since={since} ai={ai} />
            : <button className={`${ui.primary} w-full`} disabled={!chosenDocs.length} onClick={run}>{`자료 ${chosenDocs.length}개로 계산하기`}</button>}
          {err && <p className="text-red-700">{err}</p>}
        </div>
      ) : (
        <div className="space-y-3 text-sm">
          {(mine.tasks > 0 || overall.tasks > 0) && <p className="rounded-lg bg-surface px-3 py-2 text-[13px] text-neutral-600">반영한 내 속도 · {mine.tasks ? `이 과목 ${paceLine(mine)}` : `전체 과목 ${paceLine(overall)}`}</p>}
          <ul className="max-h-[52dvh] space-y-1 overflow-y-auto">
            {all.map((e, i) => {
              const t = e.taskId ? list.find((x) => x.id === e.taskId) : undefined;
              return (
                <li key={i}>
                  <label className="flex cursor-pointer gap-2 rounded-md px-1 py-1.5 hover:bg-neutral-50">
                    <input type="checkbox" className="mt-1 h-4 w-4 accent-[#4f46e5]" checked={on[i]} onChange={() => setOn(on.map((v, k) => (k === i ? !v : v)))} />
                    <span>
                      <b className="font-medium">{t ? t.title : `새 항목 · ${e.title}`}</b>{!t && <span className="text-neutral-500"> ({KIND[e.kind ?? "study"]})</span>}
                      <span className="block text-neutral-700">
                        {docTitle(e.doc)} p.{e.start}–{e.end} ({e.end - e.start + 1}쪽) · {t ? `${fmtH(t.estHours)} → ` : ""}<b className="font-semibold">{fmtH(hoursOf(e))}</b>
                        {e.difficulty && DIFF[e.difficulty] && <span className={`ml-1.5 rounded-md px-1.5 py-px text-[11.5px] font-semibold ${DIFF[e.difficulty]}`}>{e.difficulty}</span>}
                        {rowOf(e.taskId)?.state === "done" && rowOf(e.taskId)?.impliedTotal != null && <span className="ml-1.5 rounded-md bg-accent-soft px-1.5 py-px text-[11.5px] font-semibold text-accent-strong">실제 걸린 시간</span>}
                      </span>
                      {e.reason && <span className="block text-[13px] text-neutral-500">{e.reason}</span>}
                    </span>
                  </label>
                </li>
              );
            })}
            {!all.length && <li className="text-neutral-600">맞는 쪽 범위를 찾지 못했어요.</li>}
          </ul>
          <button className={`${ui.primary} w-full`} disabled={!on.some(Boolean)} onClick={apply}>고른 {on.filter(Boolean).length}개 적용</button>
        </div>
      )}
    </Sheet>
  );
}

/** 계산을 기다리는 동안: 읽는 자료가 차례로 훑어지고, 경과 시간이 흐른다 (실제 진행률은 알 수 없어 시간만 보여 준다) */
function Reading({ docs, since, ai }: { docs: string[]; since: number; ai: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const sec = Math.max(0, Math.floor((now - since) / 1000));
  const cur = Math.floor(sec / 4) % Math.max(1, docs.length); // 4초마다 다음 자료로 빛이 옮겨 간다
  return (
    <div className="animate-rise rounded-2xl bg-accent-soft/60 p-4" role="status">
      <div className="flex items-center gap-2.5 text-[13.5px] font-semibold">
        <BrandLoader size={30} />{ai}가 자료를 읽고 계산하는 중
        <span className="ml-auto text-[12.5px] font-medium tabular-nums text-neutral-500">{Math.floor(sec / 60)}분 {String(sec % 60).padStart(2, "0")}초째</span>
      </div>
      <div className="relative mt-3 h-1 overflow-hidden rounded-full bg-neutral-200"><span className="note-flow absolute inset-y-0 left-0 w-1/3 rounded-full bg-accent" /></div>
      <ul className="mt-3 space-y-1.5">
        {docs.map((d, i) => (
          <li key={d + i} className={`relative flex items-center gap-2 overflow-hidden rounded-lg px-2.5 py-1.5 text-[13px] transition-colors duration-500 ${i === cur ? "bg-paper font-medium shadow-soft" : "text-neutral-500"}`}>
            <Icon name="file" className={`h-3.5 w-3.5 shrink-0 ${i === cur ? "text-accent" : ""}`} />
            <span className="truncate">{d}</span>
            {i === cur && <span aria-hidden="true" className="note-scan pointer-events-none absolute inset-x-0 h-6 bg-gradient-to-b from-transparent via-[color-mix(in_srgb,var(--color-accent)_14%,transparent)] to-transparent" />}
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-[12px] text-neutral-500">자료 분량에 따라 보통 2~10분 걸려요. 이 창은 열어 두세요.</p>
    </div>
  );
}
