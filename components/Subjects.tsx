"use client";
import { readiness } from "@/lib/session";
import { openMaterial } from "@/lib/files";
import { chapterStats } from "@/lib/review";
import { canMakeNotes } from "@/lib/notes";
import { useSide } from "@/lib/side";
import { useFlip } from "@/lib/flip";
import { useEffect, useRef, useState } from "react";
import { addDays, orderedTasks, type Schedule } from "@/lib/scheduler";
import { uid, useStore } from "@/lib/store";
import { dday, fmtDayLong, fmtH, fmtMD, KIND, wdName } from "@/lib/format";
import type { Subject, Task } from "@/lib/types";
import { Bar, CountUp, Dot, Drawer, Icon, Ring, tint, ui } from "./ui";
import { MaterialBox } from "./Materials";
import { PinSheet } from "./sheets";
import NotesPanel from "./NotesPanel";
import EstimateSheet from "./EstimateSheet";

function stats(s: Subject, tasks: Task[], schedule: Schedule) {
  const list = orderedTasks(tasks, s.id);
  const est = list.reduce((a, t) => a + t.estHours, 0);
  return {
    list,
    progress: est ? list.reduce((a, t) => a + t.estHours * t.doneFraction, 0) / est : 0,
    left: list.reduce((a, t) => a + (schedule.remaining[t.id] ?? 0), 0),
    done: list.filter((t) => t.doneFraction >= 1).length,
    unfinished: list.reduce((a, t) => a + t.estHours * (1 - t.doneFraction), 0), // 예상 시간 기준 못 한 분량
  };
}

export default function Subjects({ schedule, today, selected, onSelect }: { schedule: Schedule; today: string; selected: string | null; onSelect: (id: string) => void }) {
  const { subjects, tasks } = useStore();
  const sorted = [...subjects].sort((a, b) => a.examDate.localeCompare(b.examDate));
  const PALETTE = ["#cf7a6d", "#cfa258", "#5f9e85", "#6d8ec3", "#9a85c6", "#8a8f99"];
  const blank = (): Subject => ({ id: uid(), name: "", shortName: "", examDate: addDays(today, 14), color: PALETTE.find((c) => !subjects.some((s) => s.color === c)) ?? PALETTE[subjects.length % PALETTE.length] });
  const [draft, setDraft] = useState<Subject | null>(() => (subjects.length ? null : blank())); // 과목이 없으면 바로 추가 화면
  const current = sorted.find((s) => s.id === selected) ?? sorted.find((s) => s.examDate >= today) ?? sorted[0];

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <h1 className={ui.h1}>과목</h1>
        <button className={`${ui.secondary} ml-auto`} onClick={() => setDraft(blank())}>
          <Icon name="plus" className="h-4 w-4" />과목 추가
        </button>
      </header>
      <div className="grid items-start gap-10 @4xl:grid-cols-[250px_minmax(0,1fr)]">
        <ul className="-mx-2 space-y-1 [perspective:900px]">
          {sorted.map((s) => {
            const st = stats(s, tasks, schedule);
            const active = !draft && current?.id === s.id;
            return (
              <li key={s.id}>
                <button onClick={() => { setDraft(null); onSelect(s.id); }} aria-current={active ? "true" : undefined}
                  className={`spot tilt relative isolate block w-full rounded-xl px-3 py-3 text-left transition-[background] duration-200 ${active ? "" : "hover:bg-surface"}`}
                  style={{ ["--spot" as string]: s.color }}>
                  {/* 고른 과목 바탕: 다른 과목을 고르면 미끄러져 옮겨 간다 */}
                  {active && <span aria-hidden="true" className="absolute inset-0 -z-10 rounded-xl [view-transition-name:subj-pill]" style={{ background: `color-mix(in srgb, ${s.color} 9%, var(--color-paper))`, boxShadow: `inset 3px 0 0 ${s.color}` }} />}
                  <span className="flex items-center gap-2">
                    <Dot color={s.color} className="h-2.5 w-2.5" />
                    <span className="text-[14.5px] font-semibold">{s.shortName}</span>
                    {s.sample && <span className="rounded-md bg-accent-soft px-1.5 py-px text-[11px] font-semibold text-accent">예시</span>}
                    <span className="ml-auto whitespace-nowrap text-[12px] tabular-nums text-neutral-600">{fmtMD(s.examDate)} · <b className={s.examDate === today ? "text-[#b3452f]" : "text-neutral-800"}>{s.examDate < today ? "시험 종료" : dday(today, s.examDate)}</b></span>
                  </span>
                  <Bar value={st.progress} color={s.color} className="my-1.5" label={`${s.shortName} 진행률`} />
                  <span className="block text-[12px] text-neutral-600">{Math.round(st.progress * 100)}% · {st.done}/{st.list.length}개 완료 · {s.examDate < today ? (st.unfinished > 0.01 ? `미완료 ${fmtH(Math.round(st.unfinished * 2) / 2)}` : "모두 완료") : `${fmtH(Math.round(st.left * 2) / 2)} 남음`}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {draft ? <SubjectDetail key={draft.id} subject={draft} isNew schedule={schedule} today={today} onDone={(id) => { setDraft(null); if (id) onSelect(id); }} />
          : current && <SubjectDetail key={current.id} subject={current} schedule={schedule} today={today} onDone={() => {}} />}
      </div>
    </div>
  );
}

type Draft = Task & { est: string; pct: string };

function SubjectDetail({ subject, isNew, schedule, today, onDone }: { subject: Subject; isNew?: boolean; schedule: Schedule; today: string; onDone: (id?: string) => void }) {
  const listRef = useRef<HTMLUListElement>(null);
  const { tasks, materials, saveSubject, removeSubject } = useStore();
  const [editing, setEditing] = useState(!!isNew);
  const [s, setS] = useState(subject);
  const [list, setList] = useState<Draft[]>([]);
  const [showFiles, setShowFiles] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const openNotes = useSide((x) => x.openNotes), openEst = useSide((x) => x.openEst);
  useEffect(() => {
    if (openEst !== subject.id) return;
    setEstOpen(true);
    useSide.setState({ openEst: null });
  }, [openEst, subject.id]);
  useEffect(() => {
    if (openNotes !== subject.id) return;
    setNotesOpen(true);
    useSide.setState({ openNotes: null });
  }, [openNotes, subject.id]);
  const [estOpen, setEstOpen] = useState(false);
  const [pinFor, setPinFor] = useState<Task | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const st = stats(subject, tasks, schedule);
  useFlip(listRef, st.list.map((t) => t.id).join()); // 순서 바꾸기·추가·삭제가 미끄러지듯
  const files = materials.filter((m) => m.subjectId === subject.id).length;
  const chats = useSide((x) => x.chats);
  const rd = readiness(subject.id, tasks, chats);
  // 단원(공부 항목)별 퀴즈 정답률: 문제의 근거 쪽이 항목의 쪽 범위에 들면 그 항목 몫
  const ch = chapterStats(tasks.filter((t) => t.subjectId === subject.id), materials, (chats[subject.id] ?? []).flatMap((m) => m.quiz ?? []));
  const weak = Object.entries(ch).filter(([, v]) => v.total >= 2 && v.right / v.total < 0.6).sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total);
  // 새 PDF가 들어오면 '자료로 시간 계산'을 먼저 제안한다 (처음 열 때 이미 있던 자료는 제외)
  const pdfCount = materials.filter((m) => m.subjectId === subject.id && m.type === "file").length;
  const prevPdf = useRef(pdfCount);
  const [suggestEst, setSuggestEst] = useState(false);
  useEffect(() => { if (pdfCount > prevPdf.current) setSuggestEst(true); prevPdf.current = pdfCount; }, [pdfCount]);
  const over = subject.examDate <= today;

  const startEdit = () => {
    setS(subject);
    setList(st.list.map((t) => ({ ...t, est: String(t.estHours), pct: String(Math.round(t.doneFraction * 100)) })));
    setEditing(true);
  };
  const patch = (i: number, p: Partial<Draft>) => setList(list.map((t, j) => (j === i ? { ...t, ...p } : t)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    setList(next);
  };
  const addRow = () => setList([...list, { id: uid(), subjectId: s.id, title: "", estHours: 1, est: "1", pct: "0", order: list.length, kind: "study", doneFraction: 0 }]);
  const valid = s.name.trim() && s.examDate && list.every((t) => t.title.trim() && +t.est > 0);
  function save() {
    if (!valid) return;
    saveSubject(
      { ...s, name: s.name.trim(), shortName: s.shortName.trim() || s.name.trim() },
      list.map(({ pct, est, ...t }) => ({ ...t, title: t.title.trim(), estHours: Math.round(+est * 2) / 2, doneFraction: Math.min(100, Math.max(0, +pct || 0)) / 100 })),
    );
    setEditing(false);
    onDone(s.id);
  }

  // 공부 항목별 예정 날짜 (남은 계획 기준)
  const plan = (id: string) => schedule.days.filter((d) => d.slots.some((x) => x.taskId === id)).map((d) => ({ date: d.date, hours: d.slots.find((x) => x.taskId === id)!.hours }));
  const when = (t: Task) => {
    if (t.doneFraction >= 1) return "완료";
    const p = plan(t.id);
    if (!p.length) return over ? "미완료" : "미배정";
    return p.length === 1 ? `${fmtMD(p[0].date)} ${wdName(p[0].date)}` : `${fmtMD(p[0].date)}~${fmtMD(p.at(-1)!.date)}`;
  };

  return (
    <section className="animate-fade @container min-w-0">
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        {editing ? (
          <div className="grid flex-1 grid-cols-2 gap-2 @xl:grid-cols-[1fr_120px_150px_80px]">
            <label className="text-[12px] text-neutral-500">과목명<input className={`${ui.input} mt-0.5`} value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} placeholder="예: 데이터베이스" /></label>
            <label className="text-[12px] text-neutral-500">짧은 이름<input className={`${ui.input} mt-0.5`} value={s.shortName} onChange={(e) => setS({ ...s, shortName: e.target.value })} placeholder="예: 데베" /></label>
            <label className="text-[12px] text-neutral-500">시험일<input type="date" className={`${ui.input} mt-0.5`} value={s.examDate} onChange={(e) => setS({ ...s, examDate: e.target.value })} /></label>
            <label className="text-[12px] text-neutral-500">색상<input type="color" className="mt-0.5 h-9 w-full cursor-pointer rounded-lg bg-paper p-1 shadow-soft" value={s.color} onChange={(e) => setS({ ...s, color: e.target.value })} /></label>
          </div>
        ) : (
          <div className="min-w-64 flex-1">
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold" style={{ ...tint(subject.color, 16), viewTransitionName: `subj-${subject.id}` }}><Dot color={subject.color} className="h-2 w-2" />{subject.shortName}</span>
            <h2 className="w-fit text-[26px] font-bold leading-tight tracking-[-0.03em] [view-transition-name:subj-title]">{subject.name}</h2>
            {subject.sample && <p className="animate-fade mt-2 w-fit rounded-lg bg-accent-soft px-2.5 py-1 text-[12.5px] text-accent-strong">예시 과목이에요. &apos;수정&apos;을 눌러 내 과목으로 바꾸거나, 수정 화면에서 지워도 돼요.</p>}
            <p className="mt-1.5 text-[14px] text-neutral-500">{fmtDayLong(subject.examDate)} 시험 · <b className={subject.examDate === today ? "text-[#b3452f]" : "text-neutral-800"}>{subject.examDate < today ? "시험 종료" : dday(today, subject.examDate)}</b>
</p>
          </div>
        )}
        <div className="flex gap-1.5">
          {editing ? (
            <>
              {!isNew && <button className={ui.danger} onClick={() => confirm(`'${subject.name}' 과목을 지울까요? 공부 기록은 남아요.`) && (removeSubject(subject.id), onDone())}>과목 삭제</button>}
              <button className={ui.ghost} onClick={() => (isNew ? onDone() : setEditing(false))}>취소</button>
              <button className={ui.primary} onClick={save} disabled={!valid}>저장</button>
            </>
          ) : (
            <>
              <button className={ui.primary} onClick={() => setNotesOpen(true)}><Icon name="sparkles" className="h-4 w-4" />정리본 만들기</button>
              <button className={ui.secondary} onClick={() => setEstOpen(true)}>자료로 시간 계산</button>
              <button className={ui.secondary} onClick={() => setShowFiles(!showFiles)} aria-expanded={showFiles}><Icon name="folder" className="h-4 w-4" />자료함{files ? ` ${files}` : ""}</button>
              <button className={ui.secondary} onClick={startEdit}><Icon name="pencil" className="h-4 w-4" />수정</button>
            </>
          )}
        </div>
      </div>

      {!editing && (
        <div className="spot mt-6 flex items-center gap-5 rounded-2xl bg-surface px-5 py-4" style={{ ["--spot" as string]: subject.color }}>
          <Ring value={st.progress} size={56} stroke={6} color={subject.color}><span className="text-[12px] font-bold tabular-nums"><CountUp value={Math.round(st.progress * 100)} suffix="%" /></span></Ring>
          <dl className="grid flex-1 grid-cols-4 gap-4">
            <div><dt className="text-[12px] font-medium text-neutral-500">완료한 항목</dt><dd className="text-[18px] font-bold tabular-nums">{st.done}<span className="text-[14px] font-medium text-neutral-400"> / {st.list.length}</span></dd></div>
            <div><dt className="text-[12px] font-medium text-neutral-500">남은 공부</dt><dd className="text-[18px] font-bold tabular-nums">{fmtH(Math.round(st.left * 2) / 2)}</dd></div>
            <div title={rd.acc != null ? `진행률 ${Math.round(rd.progress * 100)}% · 퀴즈 정답률 ${Math.round(rd.acc * 100)}% (최근 ${rd.answered}문제)` : "퀴즈를 3문제 이상 풀면 정답률도 반영돼요"}><dt className="text-[12px] font-medium text-neutral-500">준비도</dt><dd className="text-[18px] font-bold tabular-nums"><CountUp value={Math.round(rd.score * 100)} suffix="%" /></dd></div>
            <div><dt className="text-[12px] font-medium text-neutral-500">시험까지</dt><dd className="text-[18px] font-bold tabular-nums">{subject.examDate < today ? "종료" : dday(today, subject.examDate)}</dd></div>
          </dl>
        </div>
      )}
      {weak.length > 0 && !editing && (
        <div className="animate-rise mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-[#fbefe9] px-4 py-3 text-[13.5px] text-[#8a3a28]">
          <Icon name="alert" className="h-4 w-4 shrink-0" /><b>약한 단원</b>
          {weak.slice(0, 4).map(([tid, v]) => {
            const t = tasks.find((x) => x.id === tid);
            const m = t?.pages && materials.find((x) => x.id === t.pages!.materialId);
            return <button key={tid} onClick={() => m && openMaterial(m, t!.pages!.start)} className="rounded-lg bg-paper/70 px-2 py-0.5 font-medium hover:bg-paper">{t?.title} {Math.round((v.right / v.total) * 100)}%</button>;
          })}
        </div>
      )}
      {suggestEst && !editing && canMakeNotes() && (
        <div className="animate-rise mt-4 flex items-center gap-3 rounded-2xl bg-accent-soft py-3 pl-4 pr-2.5 text-[13.5px]">
          <Icon name="sparkles" className="h-4 w-4 shrink-0 text-accent" />
          <p className="flex-1">새 자료가 들어왔어요. 공부 항목마다 볼 쪽과 걸릴 시간을 자료로 다시 계산할까요?</p>
          <button className={ui.primary} onClick={() => { setSuggestEst(false); setEstOpen(true); }}>계산하기</button>
          <button className={ui.ghost} onClick={() => setSuggestEst(false)}>나중에</button>
        </div>
      )}
      {showFiles && !editing && <div className="animate-fade mt-4 rounded-2xl bg-surface px-5 py-3"><MaterialBox subjectId={subject.id} tasks={st.list} /></div>}

      {editing ? (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral-200/70"><tr>
              <th className={`${ui.th} w-16`}>순서</th><th className={ui.th}>공부 항목</th><th className={`${ui.th} w-28`}>유형</th>
              <th className={`${ui.th} w-24`}>예상 시간</th><th className={`${ui.th} w-24`}>진행률(%)</th><th className={`${ui.th} w-20`}>쪽수</th><th className="w-10" />
            </tr></thead>
            <tbody className="divide-y divide-neutral-100">
              {list.map((t, i) => (
                <tr key={t.id}>
                  <td className="px-2 py-1 whitespace-nowrap">
                    <button className={`${ui.icon} h-7 w-7`} onClick={() => move(i, -1)} disabled={i === 0} aria-label="위로"><Icon name="up" className="h-4 w-4" /></button>
                    <button className={`${ui.icon} h-7 w-7`} onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="아래로"><Icon name="down" className="h-4 w-4" /></button>
                  </td>
                  <td className="px-2 py-1"><input className={ui.input} value={t.title} aria-label="공부 항목 이름" onChange={(e) => patch(i, { title: e.target.value })} placeholder="공부 항목 이름" /></td>
                  <td className="px-2 py-1">
                    <select className={ui.input} value={t.kind} aria-label="유형" onChange={(e) => patch(i, { kind: e.target.value as Task["kind"] })}>
                      <option value="study">공부</option><option value="practice">문제풀이</option><option value="review">복습</option>
                    </select>
                  </td>
                  <td className="px-2 py-1"><input className={ui.input} inputMode="decimal" aria-label="예상 시간" value={t.est} onChange={(e) => patch(i, { est: e.target.value.replace(/[^\d.]/g, "") })} /></td>
                  <td className="px-2 py-1"><input className={ui.input} inputMode="numeric" aria-label="진행률" value={t.pct} onChange={(e) => patch(i, { pct: e.target.value.replace(/\D/g, "") })} /></td>
                  <td className="px-2 py-1"><input className={ui.input} inputMode="numeric" aria-label="쪽수" placeholder="선택" value={t.amount ?? ""} onChange={(e) => patch(i, { amount: e.target.value ? +e.target.value.replace(/\D/g, "") : undefined })} /></td>
                  <td className="px-1"><button className={`${ui.icon} hover:text-red-600`} onClick={() => setList(list.filter((_, j) => j !== i))} aria-label="삭제"><Icon name="trash" className="h-4 w-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-3 py-2"><button className={ui.ghost} onClick={addRow}><Icon name="plus" className="h-4 w-4" />공부 항목 추가</button></div>
        </div>
      ) : (
        // 표 폭을 기준으로 칸 수를 정한다 (화면 전체 폭이 아니라: 창이 좁거나 옆 패널이 열려도 제목이 눌리지 않게)
        <div className="@container mt-6">
          <div className="grid grid-cols-[24px_minmax(0,1fr)_76px_92px] @xl:grid-cols-[28px_minmax(0,1fr)_80px_110px_96px_36px] @3xl:grid-cols-[28px_minmax(0,1fr)_80px_90px_90px_150px_110px_36px] items-center gap-x-3 border-b border-neutral-200/70 px-2 pb-2 text-[12px] font-semibold text-neutral-400">
            <span /><span>공부 항목</span><span className="hidden @3xl:block">유형</span><span className="hidden text-right @3xl:block">예상</span><span className="text-right">남은 시간</span><span className="hidden @xl:block">진행률</span><span>예정</span><span className="hidden @xl:block" />
          </div>
          <ul ref={listRef}>
            {st.list.map((t) => {
              const complete = t.doneFraction >= 1;
              const p = plan(t.id);
              const doc = t.pages && materials.find((m) => m.id === t.pages!.materialId);
              return (
                <li key={t.id} data-flip={t.id} className="group border-b border-neutral-200/50 last:border-0">
                  <div className="grid grid-cols-[24px_minmax(0,1fr)_76px_92px] @xl:grid-cols-[28px_minmax(0,1fr)_80px_110px_96px_36px] @3xl:grid-cols-[28px_minmax(0,1fr)_80px_90px_90px_150px_110px_36px] items-center gap-x-3 rounded-xl px-2 py-3 transition-colors hover:bg-surface">
                    {/* 전체 항목 완료 여부 (누를 수 없음: 체크만으로 공부 기록이 생기지 않도록) */}
                    <span title={complete ? "전체 완료" : t.doneFraction > 0 ? "진행 중" : "시작 전"} className="grid place-items-center">
                      <Ring value={t.doneFraction} size={20} stroke={3} color={subject.color} />
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-[15px] font-semibold leading-snug tracking-[-0.01em] ${complete ? "text-neutral-400 line-through decoration-neutral-300" : ""}`}>{t.title}</span>
                      {doc && <span className="mt-0.5 block truncate text-[12px] text-neutral-500">{doc.title} · p.{t.pages!.start}–{t.pages!.end}</span>}
                      {ch[t.id] && (() => { const v = ch[t.id], pct = v.right / v.total; return (
                        <span title="이 범위에서 나온 퀴즈 정답" className="mt-1 inline-flex items-center gap-1 rounded-md px-1.5 py-px text-[11.5px] font-semibold tabular-nums"
                          style={{ background: pct >= 0.8 ? "#e6f2ea" : pct >= 0.5 ? "#f8eedb" : "#fbebe7", color: pct >= 0.8 ? "#24603f" : pct >= 0.5 ? "#8a6216" : "#a8402c" }}>퀴즈 {v.right}/{v.total}</span>); })()}
                    </span>
                    <span className="hidden text-[13px] text-neutral-500 @3xl:block">{KIND[t.kind]}</span>
                    <span className="hidden text-right text-[13.5px] tabular-nums text-neutral-700 @3xl:block">{fmtH(t.estHours)}</span>
                    <span className="text-right text-[13.5px] tabular-nums text-neutral-500">{complete ? "–" : fmtH(Math.round((schedule.remaining[t.id] ?? 0) * 2) / 2)}</span>
                    <span className="hidden items-center gap-2 @xl:flex"><Bar value={t.doneFraction} color={subject.color} className="flex-1" label="진행률" /><span className="w-9 text-right text-[12.5px] font-medium tabular-nums text-neutral-500">{Math.round(t.doneFraction * 100)}%</span></span>
                    <span className="text-[13px]">
                      {p.length > 1 ? (
                        <button className="tabular-nums text-accent hover:underline" onClick={() => setOpen(open === t.id ? null : t.id)} aria-expanded={open === t.id}>{when(t)}</button>
                      ) : <span className={`tabular-nums ${when(t) === "미배정" ? "font-semibold text-[#b3452f]" : when(t) === "완료" || when(t) === "미완료" ? "text-neutral-400" : "text-neutral-600"}`}>{when(t)}</span>}
                    </span>
                    <span className="hidden text-right @xl:block">
                      {!complete && !over && (
                        <button className={`${ui.icon} opacity-0 group-hover:opacity-100 focus:opacity-100`} onClick={() => setPinFor(t)} aria-label={`${t.title} 오늘 공부하기`} title="오늘 공부하기"><Icon name="pin" className="h-4 w-4" /></button>
                      )}
                    </span>
                  </div>
                  {open === t.id && (
                    <p className="animate-fade pb-3 pl-[52px] text-[13px] text-neutral-600">
                      {p.map((x) => `${fmtMD(x.date)} ${wdName(x.date)} ${fmtH(x.hours)}`).join("  ·  ")}
                    </p>
                  )}
                </li>
              );
            })}
            {!st.list.length && <li className="px-4 py-10 text-center text-neutral-500">공부 항목이 없어요. 수정을 눌러 추가해 주세요.</li>}
          </ul>
        </div>
      )}
      {pinFor && <PinSheet task={pinFor} date={today} today={today} schedule={schedule} onClose={() => setPinFor(null)} />}
      {estOpen && <EstimateSheet subject={subject} onClose={() => setEstOpen(false)} />}
      {notesOpen && <Drawer title={`${subject.shortName} 정리본 만들기`} onClose={() => setNotesOpen(false)}><NotesPanel subject={subject} /></Drawer>}
    </section>
  );
}
