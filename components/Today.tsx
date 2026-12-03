"use client";
import { useRef, useState } from "react";
import { StateCard } from "./States";
import { useAIName } from "@/lib/aiClient";
import { ExamRetro, PatternHint, TodayReview } from "./Review";
import { addDays, hoursFor, orderedTasks, type Schedule } from "@/lib/scheduler";
import { uid, useStore } from "@/lib/store";
import { dday, fmtClock, fmtDay, fmtDayLong, fmtH, fmtMD, KIND, wdName, fmtShort } from "@/lib/format";
import type { Task } from "@/lib/types";
import { Bar, Check, CountUp, Icon, PlayStop, Ring, Sheet, tint, ui } from "./ui";
import { MaterialLinks } from "./Materials";
import { PinSheet, RecordSheet, TaskPicker, TodayPicker } from "./sheets";
import { DaySheet } from "./Plan";
import { taskFor, useNow } from "./Timer";
import { dayInfo } from "./dayData";
import { Briefing, DayEnd, ExamEve } from "./DayCards";
import { AlertBox, AlertChip, useAlerts } from "./Alerts";
import { readiness } from "@/lib/session";
import { ExamRail, FlipText, RollText, TripleRing } from "./Design";
import { useSide } from "@/lib/side";
import { openMaterial } from "@/lib/files";
import type { Tab } from "./App";
import { Welcome } from "./Welcome";
import { useFlip } from "@/lib/flip";
import { t } from "@/lib/i18n";

type Row = { task: Task; planned: number; pinnedHours: number; done: number };
const compact = fmtShort;

export default function Dashboard({ schedule, today, go, openClaude }: { schedule: Schedule; today: string; go: (t: Tab, sid?: string) => void; openClaude: () => void }) {
  const { subjects, tasks, logs, availability, addLog, removeLog, unpin, setOverride, timer, startTimer, stopTimer } = useStore();
  const [recordFor, setRecordFor] = useState<Task | null>(null);
  const [pinFor, setPinFor] = useState<Task | null>(null);
  const [other, setOther] = useState(false);
  const [editHours, setEditHours] = useState(false);
  const [picking, setPicking] = useState(false);
  const [dayOpen, setDayOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const now = useNow(!!timer);
  const chats = useSide((s) => s.chats);
  const aiName = useAIName((s) => s.name);
  const listRef = useRef<HTMLUListElement>(null);

  const sub = (id: string) => subjects.find((s) => s.id === id)!;
  const day = schedule.days[0]?.date === today ? schedule.days[0] : undefined;
  const todayLogs = logs.filter((l) => l.date === today);
  const doneBy = new Map<string, number>();
  for (const l of todayLogs) doneBy.set(l.taskId, (doneBy.get(l.taskId) ?? 0) + l.hoursSpent);
  const studied = todayLogs.reduce((a, l) => a + l.hoursSpent, 0);
  const left = day?.slots.reduce((a, s) => a + s.hours, 0) ?? 0;
  const goal = studied + left;
  const running = timer ? Math.max(0, (now - timer.startedAt) / 1000) : 0;

  const active: Row[] = (day?.slots ?? []).map((s) => ({ task: tasks.find((t) => t.id === s.taskId)!, planned: s.hours, pinnedHours: s.pinnedHours ?? 0, done: doneBy.get(s.taskId) ?? 0 }));
  const finished: Row[] = [...doneBy].filter(([id]) => !day?.slots.some((s) => s.taskId === id)).map(([id, h]) => ({ task: tasks.find((t) => t.id === id)!, planned: 0, pinnedHours: 0, done: h })).filter((r) => r.task);
  const rows = [...finished, ...active].filter((r) => r.task);
  const order = [...new Set(rows.map((r) => r.task.subjectId))];
  rows.sort((a, b) => order.indexOf(a.task.subjectId) - order.indexOf(b.task.subjectId));
  useFlip(listRef, rows.map((r) => r.task.id + (r.planned === 0 ? "d" : "")).join());
  const allDone = goal > 0 && left === 0;
  const al = useAlerts(schedule);
  // 위에 크게: 재는 중인 공부, 없으면 오늘 남은 첫 공부 (앱을 열면 바로 누를 곳이 보이게)
  const upNext = rows.find((r) => timer?.taskId === r.task.id) ?? (timer ? undefined : rows.find((r) => r.planned > r.done));

  const sorted = [...subjects].sort((a, b) => a.examDate.localeCompare(b.examDate));
  const next = sorted.find((s) => s.examDate >= today);
  const resting = availability.overrides[today]?.hours === 0;
  const week = [...Array(7)].map((_, i) => dayInfo(addDays(today, i), today, schedule, logs, tasks, subjects, availability));
  const nextDays = next ? Math.round((Date.parse(next.examDate) - Date.parse(today)) / 864e5) : 99;
  const subjSec = (sid: string) => todayLogs.filter((l) => tasks.find((t) => t.id === l.taskId)?.subjectId === sid).reduce((a, l) => a + l.hoursSpent * 3600, 0) + (timer?.subjectId === sid ? running : 0);

  function complete(r: Row) {
    if (busy) return;
    setBusy(r.task.id);
    const f = schedule.factors[r.task.subjectId] ?? 1;
    const delta = Math.min(1 - r.task.doneFraction, r.planned / Math.max(0.01, r.task.estHours * f));
    addLog({ id: uid(), date: today, taskId: r.task.id, hoursSpent: r.planned, fractionDelta: delta }, t("{title} 완료", { title: r.task.title }), true);
    setTimeout(() => setBusy(null), 300);
  }
  function undo(r: Row) {
    const last = todayLogs.filter((l) => l.taskId === r.task.id).at(-1);
    if (last && confirm(t("'{title}' 오늘 기록 {h}을 취소할까요?", { title: r.task.title, h: fmtH(last.hoursSpent) }))) removeLog(last.id, true);
  }

  const heading = resting ? t("오늘은 쉬는 날이에요") : allDone ? t("오늘 공부를 모두 끝냈어요") : left > 0 ? t("오늘은 {h} 공부해요", { h: fmtH(goal) }) : t("오늘은 할 공부가 없어요");

  return (
    <div className="space-y-9">
      <header className="flex flex-wrap items-end gap-x-8 gap-y-5">
        <div className="hero-recede min-w-0">
          <p className="mb-2 flex items-center gap-2 text-[13.5px] font-medium text-neutral-500">
            {fmtDayLong(today)}
            <AlertChip a={al} />
            {next && (
              <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${nextDays <= 3 ? "bg-[#fbe7e2] text-[#a8402c]" : "bg-neutral-100 text-neutral-600"}`}>
                {t("{name} 시험 {d}", { name: next.shortName, d: dday(today, next.examDate) })}
              </span>
            )}
          </p>
          <h1 className="text-[34px] font-bold leading-tight tracking-[-0.035em]">{heading}</h1>
          {upNext && !resting && (() => {
            const s = sub(upNext.task.subjectId);
            const on = timer?.taskId === upNext.task.id;
            return (
              <button onClick={() => (on ? stopTimer(today) : startTimer(upNext.task.id, s.id, today))}
                className="animate-rise group mt-4 flex max-w-full items-center gap-3 rounded-2xl py-2 pl-2 pr-4 text-left transition-[background,box-shadow] hover:shadow-soft"
                style={{ background: `color-mix(in srgb, ${s.color} ${on ? 16 : 9}%, var(--color-paper))` }}>
                <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white shadow-[0_2px_6px_rgba(20,20,40,.15)] transition-transform group-hover:scale-105" style={{ background: s.color }}>
                  {on && <span className="animate-breathe absolute inset-0 rounded-xl" style={{ background: s.color }} />}
                  <PlayStop on={on} className="relative h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[12px] font-medium" style={{ color: `color-mix(in srgb, ${s.color} 70%, var(--ink))` }}>{on ? t("공부 중") : t("지금 할 공부")} · {s.shortName}</span>
                  <span className="block truncate text-[15.5px] font-semibold tracking-[-0.01em]">{upNext.task.title}</span>
                </span>
                <span className="ml-2 shrink-0 text-[13px] tabular-nums text-neutral-500">{on ? fmtClock(running) : fmtH(Math.max(0.5, upNext.planned - upNext.done))}</span>
              </button>
            );
          })()}
          {!resting && <Continue today={today} rows={rows} />}
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-x-5 gap-y-3">
          <div className="whitespace-nowrap text-right">
            <p className={`text-[32px] font-[650] leading-none tabular-nums tracking-[-0.03em] ${timer ? "text-accent" : ""}`}><RollText text={fmtClock(studied * 3600 + running)} /></p>
            <p className="mt-2 text-[13px] text-neutral-500">
              {timer ? <span className="font-medium text-accent">{t("{name} 재는 중", { name: sub(timer.subjectId)?.shortName ?? "" })}</span> : t("오늘 공부한 시간")}
              {goal > 0 && <> · {t("목표 {h}", { h: fmtH(goal) })}</>}
            </p>
          </div>
          <TripleRing today={today} study={goal ? (studied + running / 3600) / goal : 0} studied={studied + running / 3600} goal={goal} />
        </div>
      </header>
      {/* 스크롤하면 위에 붙어 나타나는 작은 막대: 오늘 공부 시간 + 지금 할 공부 (스크롤 연동을 지원하는 브라우저에서만 보인다) */}
      <div className="mini-bar-wrap">
        <div className="mini-bar text-[13px]">
          <span className={`font-semibold tabular-nums ${timer ? "text-accent" : ""}`}>{fmtClock(studied * 3600 + running)}</span>
          {goal > 0 && <span className="text-neutral-500">/ {fmtH(goal)}</span>}
          {upNext && !resting && (() => {
            const s = sub(upNext.task.subjectId), on = timer?.taskId === upNext.task.id;
            return (
              <button onClick={() => (on ? stopTimer(today) : startTimer(upNext.task.id, s.id, today))} aria-label={on ? t("{title} 멈추기", { title: upNext.task.title }) : t("{title} 시작", { title: upNext.task.title })}
                className="flex h-8 max-w-[260px] items-center gap-2 rounded-full py-1 pl-1 pr-3 text-left font-semibold transition-transform hover:scale-[1.03] active:scale-95" style={{ background: `color-mix(in srgb, ${s.color} 16%, var(--color-paper))` }}>
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-white" style={{ background: s.color }}><PlayStop on={on} className="h-3 w-3" /></span>
                <span className="truncate">{upNext.task.title}</span>
              </button>
            );
          })()}
        </div>
      </div>
      <ExamRail today={today} subjects={subjects} />

      <Welcome go={go} />
      <Briefing today={today} goal={goal} firstTitles={rows.filter((r) => r.planned > 0).map((r) => r.task.title)} />
      <ExamRetro today={today} />
      <ExamEve subjects={subjects} today={today} />
      <PatternHint today={today} />
      <AlertBox a={al} />

      <div className="grid gap-5 @4xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="spot tile min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className={`${ui.h2} shrink-0`}>{t("오늘 할 일")}</h2>
            <span className="whitespace-nowrap text-[12.5px] text-neutral-400">{t("남은 계획 {a} · 공부 가능 {b}", { a: fmtH(left), b: fmtH(hoursFor(availability, today)) })}</span>
            <span className="ml-auto flex gap-1">
              <button className={ui.ghost} onClick={() => setPicking(true)}><Icon name="check" className="h-4 w-4" />{t("오늘 할 공부 고르기")}</button>
              <button className={ui.ghost} onClick={openClaude}><Icon name="sparkles" className="h-4 w-4" />{t("{name}로 조정", { name: aiName })}</button>
            </span>
          </div>

          {rows.length === 0 ? (
            <StateCard icon={resting ? "moon" : "today"} title={resting ? t("오늘은 푹 쉬어요") : t("오늘 배정된 공부가 없어요")} desc={t("필요하면 오늘 할 공부를 직접 골라 넣을 수 있어요.")}
              action={tasks.some((t) => t.doneFraction < 1 && subjects.some((s) => s.id === t.subjectId && s.examDate > today))
                ? <button className={ui.secondary} onClick={() => setPicking(true)}>{t("오늘 할 공부 고르기")}</button>
                : <button className={ui.primary} onClick={() => go("subjects")}><Icon name="plus" className="h-4 w-4" />{t("과목에 공부 항목 넣기")}</button>} />
          ) : (
            <ul ref={listRef} className="-mx-3">
              {allDone && (
                <li className="mx-3 mb-2"><StateCard compact tone="success" title={t("오늘 계획한 공부를 모두 끝냈어요")} desc={t("수고했어요. 남은 시간은 복습이나 퀴즈로 채워도 좋아요.")} /></li>
              )}
              {rows.map((r, i) => {
                const s = sub(r.task.subjectId);
                const isDone = r.planned === 0;
                const isRunning = timer?.taskId === r.task.id;
                const partialPin = r.pinnedHours > 0 && r.pinnedHours < r.planned;
                return (
                  <li key={r.task.id} data-flip={r.task.id} style={{ animationDelay: `${i * 45}ms` }} className={`animate-rise group flex items-start gap-1.5 rounded-xl px-1.5 py-2 transition-colors hover:bg-paper ${isRunning ? "bg-accent-soft/60" : ""}`}>
                    <Check checked={isDone} disabled={busy === r.task.id} color={s.color} onClick={() => (isDone ? undo(r) : complete(r))}
                      label={isDone ? t("{title} 완료 취소", { title: r.task.title }) : t("{title} 오늘 분량 완료", { title: r.task.title })} />
                    <div className="min-w-0 flex-1 py-1">
                      <p className={`text-[15.5px] font-semibold leading-snug tracking-[-0.015em] ${isDone ? (r.task.doneFraction >= 1 ? "text-neutral-400" : "text-neutral-500") : ""}`}><span className={`strike ${isDone && r.task.doneFraction >= 1 ? "strike-on" : ""}`}>{r.task.title}</span></p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-neutral-500">
                        <span className="rounded-md px-1.5 py-[1px] text-[11.5px] font-semibold" style={tint(s.color, isDone ? 9 : 17)}>{s.shortName}</span>
                        {r.task.kind !== "study" && <span>{KIND[r.task.kind]}</span>}
                        {isDone ? <span>{t("{h} 공부함", { h: fmtH(r.done) })}</span> : (
                          <>
                            <span className="flex items-center gap-1.5">
                              <span className="h-1 w-12 overflow-hidden rounded-full bg-neutral-200"><span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${r.task.doneFraction * 100}%`, background: s.color }} /></span>
                              {t("진행률 {n}%", { n: Math.round(r.task.doneFraction * 100) })}
                            </span>
                            {r.done > 0 && <span>{t("{h} 함", { h: fmtH(r.done) })}</span>}
                            {partialPin && <span>{t("고정 {h}", { h: fmtH(r.pinnedHours) })}</span>}
                          </>
                        )}
                      </div>
                      <MaterialLinks taskId={r.task.id} />
                    </div>
                    {!isDone && (
                      <div className="flex items-center gap-0.5 self-center">
                        <button className={`${ui.icon} ${isRunning ? "" : "opacity-0 group-hover:opacity-100 focus:opacity-100"}`}
                          onClick={() => (isRunning ? stopTimer(today) : startTimer(r.task.id, r.task.subjectId, today))}
                          aria-label={isRunning ? t("{title} 타이머 멈추기", { title: r.task.title }) : t("{title} 타이머 시작", { title: r.task.title })} title={isRunning ? t("멈추기") : t("시간 재기")}>
                          <PlayStop on={isRunning} className={`h-4 w-4 ${isRunning ? "text-accent" : ""}`} />
                        </button>
                        <button className={`${ui.icon} ${r.pinnedHours ? "" : "opacity-0 group-hover:opacity-100 focus:opacity-100"}`}
                          onClick={() => (r.pinnedHours ? unpin(r.task.id, today) : setPinFor(r.task))} aria-pressed={r.pinnedHours > 0}
                          aria-label={r.pinnedHours ? t("고정 풀기") : t("오늘 일정에 고정")} title={r.pinnedHours ? t("고정 {h} · 눌러서 풀기", { h: fmtH(r.pinnedHours) }) : t("고정하기")}>
                          <Icon name="pin" className={`h-4 w-4 ${r.pinnedHours ? "fill-current text-accent" : ""}`} />
                        </button>
                      </div>
                    )}
                    <button className={`${ui.icon} self-center opacity-0 group-hover:opacity-100 focus:opacity-100`} onClick={() => setRecordFor(r.task)} aria-label={t("{title} 공부 기록하기", { title: r.task.title })} title={t("공부 기록하기")}>
                      <Icon name="pencil" className="h-4 w-4" />
                    </button>
                    <span className={`w-[84px] self-center text-right text-[14px] font-semibold tabular-nums ${isDone ? "text-neutral-400" : "text-neutral-700"}`}>
                      {isDone ? fmtH(r.done) : fmtH(r.planned)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-2 flex gap-1 border-t border-neutral-200/70 pt-3">
            <button className={ui.ghost} onClick={() => setOther(true)}><Icon name="plus" className="h-4 w-4" />{t("다른 공부 기록하기")}</button>
            <button className={ui.ghost} onClick={() => setEditHours(true)}><Icon name="clock" className="h-4 w-4" />{t("오늘 공부 시간 바꾸기")}</button>
          </div>
          <div className="mt-8"><DayEnd today={today} allDone={allDone} schedule={schedule} /></div>
        </section>

        <section className="space-y-7">
          <TodayReview today={today} />
          <div className="spot tile">
          <h2 className={`${ui.h2} mb-2`}>{t("시험까지")}</h2>
          <ul className="space-y-1">
            {sorted.map((s, si) => {
              const list = orderedTasks(tasks, s.id);
              const est = list.reduce((a, t) => a + t.estHours, 0);
              const p = est ? list.reduce((a, t) => a + t.estHours * t.doneFraction, 0) / est : 0;
              const rem = list.reduce((a, t) => a + (schedule.remaining[t.id] ?? 0), 0);
              const over = s.examDate < today;
              const days = Math.round((Date.parse(s.examDate) - Date.parse(today)) / 864e5);
              const on = timer?.subjectId === s.id;
              const tid = on ? timer!.taskId : !over ? taskFor(s, schedule) : undefined;
              const sec = subjSec(s.id);
              return (
                <li key={s.id} style={{ animationDelay: `${60 + si * 40}ms` }} className={`animate-rise group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${on ? "bg-accent-soft/70" : "hover:bg-paper"} ${over ? "opacity-55" : ""}`}>
                  <button onClick={() => go("subjects", s.id)} className="w-[52px] shrink-0 text-left" aria-label={t("{name} 과목 보기", { name: s.shortName })}>
                    <span className={`block text-[17px] font-bold tabular-nums tracking-tight ${!over && days <= 3 ? "text-[#b3452f]" : ""}`}>{over ? t("종료") : <FlipText id={`today-${s.id}`} value={dday(today, s.examDate)} className={days === 1 ? "animate-nudge" : ""} />}</span>
                  </button>
                  <button onClick={() => go("subjects", s.id)} className="min-w-0 flex-1 text-left">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[14.5px] font-semibold" style={{ viewTransitionName: `subj-${s.id}` }}>{s.shortName}</span>
                      {(() => {
                        const r = readiness(s.id, tasks, chats);
                        return <span title={t("진행률 {n}%", { n: Math.round(r.progress * 100) }) + (r.acc != null ? t(" · 퀴즈 정답률 {a}% (최근 {n}문제)", { a: Math.round(r.acc * 100), n: r.answered }) : t(" · 퀴즈를 3문제 이상 풀면 정답률도 반영돼요"))}
                          className="text-[12px] font-semibold tabular-nums text-neutral-500">{t("준비도")} <CountUp value={Math.round(r.score * 100)} suffix="%" /></span>;
                      })()}
                    </span>
                    <Bar value={readiness(s.id, tasks, chats).score} color={s.color} className="my-1.5" label={t("{name} 준비도", { name: s.shortName })} />
                    <span className="block text-[12px] text-neutral-500">
                      {fmtMD(s.examDate)} {wdName(s.examDate)} · {over ? t("시험 끝") : t("{h} 남음", { h: fmtH(Math.round(rem * 2) / 2) })}
                      {sec >= 1 && <span className={on ? "font-semibold text-accent" : ""}> · {t("오늘 {time}", { time: fmtClock(sec) })}</span>}
                    </span>
                  </button>
                  {!over && (
                    <button onClick={() => (on ? stopTimer(today) : tid && startTimer(tid, s.id, today, true))} disabled={!tid}
                      aria-label={on ? t("{title} 타이머 멈추기", { title: s.shortName }) : t("{title} 타이머 시작", { title: s.shortName })} title={on ? t("멈추기") : t("{name} 시간 재기", { name: s.shortName })}
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition-all disabled:opacity-30 ${on ? "text-white shadow-[0_2px_8px_rgba(0,0,0,.15)]" : "opacity-60 group-hover:opacity-100"}`}
                      style={on ? { background: s.color } : tint(s.color, 18)}>
                      <PlayStop on={on} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          </div>
        </section>
      </div>

      <section className="reveal">
        <div className="mb-3 flex items-center">
          <h2 className={ui.h2}>{t("이번 주")}</h2>
          <button className={`${ui.ghost} ml-auto`} onClick={() => go("plan")}>{t("전체 일정")}<Icon name="chevronRight" className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-7 gap-2.5 [perspective:900px]">
          {week.map((d, wi) => {
            const exams = subjects.filter((s) => s.examDate === d.date);
            const bySub = new Map<string, number>();
            for (const l of d.lines) bySub.set(l.subjectId, (bySub.get(l.subjectId) ?? 0) + l.hours);
            const isToday = d.date === today;
            const total = d.done + d.planned;
            return (
              <button key={d.date} onClick={() => setDayOpen(d.date)} aria-label={t("{day} 일정 보기", { day: fmtDay(d.date) })} style={{ animationDelay: `${120 + wi * 35}ms` }}
                className={`spot tilt @container animate-rise flex min-h-[132px] min-w-0 flex-col rounded-2xl p-2 text-left transition-[background,box-shadow] @[100px]:p-3 ${isToday ? "bg-accent-soft shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-accent)_40%,transparent)]" : "bg-surface hover:bg-neutral-100"}`}>
                {/* 칸이 좁으면(100px 미만) 날짜·요일을 위아래로, 칩은 점+시간만 */}
                <span className="mb-2.5 flex flex-col gap-0 px-0.5 @[100px]:flex-row @[100px]:items-baseline @[100px]:gap-1.5 @[100px]:px-1">
                  <b className={`text-[19px] font-bold tabular-nums tracking-tight ${isToday ? "text-accent" : ""}`}>{+d.date.slice(8)}</b>
                  <span className={`text-[12.5px] ${isToday ? "font-semibold text-accent" : "text-neutral-500"}`}>{isToday ? t("오늘") : wdName(d.date)}</span>
                  {total > 0 && <span className="ml-auto hidden text-[12px] font-medium tabular-nums text-neutral-400 @[100px]:inline">{compact(total)}</span>}
                </span>
                <span className="flex flex-col gap-1">
                  {exams.map((s) => <span key={s.id} className="truncate rounded-lg bg-[#f6ddd6] px-1.5 py-1 text-[12px] font-bold text-[#9c3d2b] @[100px]:px-2"><span className="hidden @[100px]:inline">{s.shortName} </span>{t("시험")}</span>)}
                  {[...bySub].map(([sid, h]) => (
                    <span key={sid} title={`${sub(sid)?.shortName} ${compact(h)}`} className="flex items-center justify-between gap-1 rounded-lg px-1.5 py-1 text-[12px] font-semibold @[100px]:px-2" style={tint(sub(sid)?.color ?? "#999", 17)}>
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full @[100px]:hidden" style={{ background: sub(sid)?.color }} />
                      <span className="hidden truncate @[100px]:inline">{sub(sid)?.shortName}</span><span className="whitespace-nowrap tabular-nums opacity-80">{compact(h)}</span>
                    </span>
                  ))}
                  {!bySub.size && !exams.length && <span className="text-[12px] text-neutral-400">{t("쉬는 날")}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {recordFor && <RecordSheet task={recordFor} factor={schedule.factors[recordFor.subjectId] ?? 1} today={today} onClose={() => setRecordFor(null)} />}
      {pinFor && <PinSheet task={pinFor} date={today} today={today} schedule={schedule} onClose={() => setPinFor(null)} />}
      {other && <TaskPicker title={t("공부 기록하기")} today={today} onPick={(t) => { setOther(false); setRecordFor(t); }} onClose={() => setOther(false)} />}
      {picking && <TodayPicker today={today} schedule={schedule} onClose={() => setPicking(false)} onAddTasks={() => { setPicking(false); go("subjects"); }} />}
      {dayOpen && <DaySheet date={dayOpen} today={today} schedule={schedule} past={dayOpen < today} onClose={() => setDayOpen(null)} />}
      {editHours && (
        <HoursSheet
          today={today}
          current={hoursFor(availability, today)}
          resting={resting}
          onSave={(h, note) => setOverride(today, h, note || (resting ? "" : availability.overrides[today]?.note) || "")}
          onRestore={() => setOverride(today, null)}
          onClose={() => setEditHours(false)}
        />
      )}
    </div>
  );
}

function HoursSheet({ today, current, resting, onSave, onRestore, onClose }: {
  today: string; current: number; resting: boolean; onSave: (h: number, note: string) => void; onRestore: () => void; onClose: () => void;
}) {
  const [h, setH] = useState(String(current));
  return (
    <Sheet title={t("오늘 공부 시간")} onClose={onClose}>
      <label className={ui.label} htmlFor="today-hours">{t("{day} 공부 가능 시간", { day: fmtDay(today) })}</label>
      <div className="flex items-center gap-2">
        <input id="today-hours" className={ui.input} inputMode="decimal" value={h} onChange={(e) => setH(e.target.value.replace(/[^\d.]/g, ""))} />
        <span className="shrink-0 text-sm text-neutral-600">{t("시간")}</span>
      </div>
      <p className="mt-2 text-[13px] text-neutral-500">{t("바꾸면 오늘 할 공부와 남은 일정을 다시 짜요.")}</p>
      <div className="mt-6 flex justify-end gap-2">
        {resting ? (
          <button className={ui.secondary} onClick={() => { onRestore(); onClose(); }}>{t("쉬기 취소")}</button>
        ) : (
          <button className={ui.secondary} onClick={() => { if (confirm(t("오늘은 쉴까요? 오늘 할 공부는 다른 날로 옮겨져요."))) { onSave(0, "쉬는 날"); onClose(); } }}>
            <Icon name="moon" className="h-4 w-4" />{t("오늘은 쉬기")}
          </button>
        )}
        <button className={ui.primary} onClick={() => { onSave(Math.min(24, +h || 0), ""); onClose(); }}>{t("저장")}</button>
      </div>
    </Sheet>
  );
}

/** 이어서 공부하기: 마지막에 본 자료를 그 쪽에서 다시 열고, 오늘 그 과목 공부가 있으면 타이머도 켠다 */
function Continue({ today, rows }: { today: string; rows: Row[] }) {
  const last = useSide((s) => s.last);
  const { materials, subjects, timer, startTimer } = useStore();
  const m = last && materials.find((x) => x.id === last.materialId);
  const s = m && subjects.find((x) => x.id === m.subjectId);
  if (!last || !m || !s || s.examDate < today) return null;
  const task = timer ? undefined : rows.find((r) => r.task.subjectId === s.id && r.planned > r.done)?.task;
  const go = () => {
    void openMaterial(m, last.page);
    useSide.setState({ chatSubject: s.id });
    if (task) startTimer(task.id, s.id, today);
  };
  return (
    <button onClick={go} className="animate-rise group mt-3 flex max-w-full items-center gap-3 rounded-2xl py-2 pl-2 pr-4 text-left transition-[background,box-shadow] hover:shadow-soft"
      style={{ background: `color-mix(in srgb, ${s.color} 9%, var(--color-paper))` }}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white shadow-[0_2px_6px_rgba(20,20,40,.15)] transition-transform group-hover:scale-105" style={{ background: s.color }}>
        <Icon name="book" className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[12px] font-medium" style={{ color: `color-mix(in srgb, ${s.color} 70%, var(--ink))` }}>{t("이어서 공부하기")} · {s.shortName}</span>
        <span className="block truncate text-[15.5px] font-semibold tracking-[-0.01em]">{m.title}{last.page ? ` · p.${last.page}` : ""}</span>
      </span>
      <span className="ml-2 shrink-0 text-[12.5px] text-neutral-500">{task ? t("열고 타이머 켜기") : t("이어서 보기")}</span>
    </button>
  );
}
