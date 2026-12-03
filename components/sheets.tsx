"use client";
import { useMemo, useState } from "react";
import { StateCard } from "./States";
import { addDays, pinWarnings, type Schedule } from "@/lib/scheduler";
import { uid, useStore } from "@/lib/store";
import { fmtClock, fmtDay, fmtH } from "@/lib/format";
import type { ProgressLog, Task } from "@/lib/types";
import { Dot, HourChips, Icon, Sheet, ui } from "./ui";

const HOURS = [0.5, 1, 1.5, 2, 3];

/** 공부 시간과 전체 진행률을 기록하거나(새 기록) 고친다(기존 기록). */
export function RecordSheet({ task, factor, today, log, onClose, initialHours, onDismiss, choices, onTaskChange }: {
  task: Task; factor: number; today: string; log?: ProgressLog; onClose: () => void;
  choices?: Task[]; onTaskChange?: (taskId: string) => void; // 어떤 공부를 했는지 고르게 할 때
  initialHours?: number; // 타이머로 잰 시간
  onDismiss?: () => void; // 저장하지 않고 닫을 때 (없으면 onClose)
}) {
  const { addLog, updateLog, removeLog, subjects } = useStore();
  const base = log ? task.doneFraction - log.fractionDelta : task.doneFraction; // 이 기록 전 진행률
  // 타이머로 잰 시간은 초 단위 그대로 둔다 (직접 바꿀 때만 입력값 사용)
  const [hours, setHours] = useState(initialHours ?? log?.hoursSpent ?? 1);
  const [custom, setCustom] = useState(!initialHours && log && !HOURS.includes(log.hoursSpent) ? String(log.hoursSpent) : "");
  const [touched, setTouched] = useState(!!log && !initialHours);
  const [progress, setProgress] = useState(Math.round((log && !initialHours ? task.doneFraction : base) * 100));
  const [pages, setPages] = useState(log?.pagesDone != null ? String(log.pagesDone) : "");
  // 자료 쪽 범위가 있으면 "어디까지 봤는지"로 진행률을 계산한다
  const rng = task.pages;
  const [reached, setReached] = useState(log?.pageReached != null ? String(log.pageReached) : "");
  const fromReached = rng && reached ? Math.min(100, Math.max(0, Math.round(((+reached - rng.start + 1) / (rng.end - rng.start + 1)) * 100))) : null;
  const matTitle = useStore((s) => (rng ? s.materials.find((m) => m.id === rng.materialId)?.title : undefined));
  const [saving, setSaving] = useState(false);
  const h = custom ? Math.max(0, +custom) : hours;
  const auto = Math.min(100, Math.round((base + h / Math.max(0.01, task.estHours * factor)) * 100));
  const fromPages = task.amount && pages ? Math.min(100, Math.round((base + +pages / task.amount) * 100)) : null;
  const value = fromReached ?? fromPages ?? (touched ? progress : auto);
  const sub = subjects.find((s) => s.id === task.subjectId);

  function save() {
    if (saving) return;
    setSaving(true);
    const patch = { hoursSpent: h, fractionDelta: value / 100 - base, pagesDone: fromPages != null ? +pages : undefined, pageReached: fromReached != null ? +reached : undefined };
    if (log) updateLog(log.id, patch);
    else addLog({ id: uid(), date: today, taskId: task.id, ...patch });
    onClose();
  }

  return (
    <Sheet title={initialHours ? "진행률 확인" : log ? "기록 고치기" : "공부 기록하기"} onClose={onDismiss ?? onClose}>
      {initialHours ? <p className="mb-3 rounded-md bg-accent-soft px-3 py-2 text-sm text-accent-strong">잰 시간 {fmtClock(initialHours * 3600)}은 이미 기록했어요. 얼마나 진행했는지만 확인해 주세요. 닫아도 시간은 남아요.</p> : null}
      {choices && onTaskChange ? (
        <div className="mb-5">
          <label className={ui.label} htmlFor="which">어떤 공부를 했나요? <span className="font-normal text-neutral-500">({sub?.shortName})</span></label>
          <select id="which" className={ui.input} value={task.id} onChange={(e) => onTaskChange(e.target.value)}>
            {choices.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </div>
      ) : <p className="mb-5 text-base"><span className="text-neutral-600">{sub?.shortName} ·</span> {task.title}</p>}
      <div className="space-y-5">
        <div>
          <span className={ui.label}>공부한 시간</span>
          <HourChips value={custom ? -1 : hours} onChange={(x) => { setHours(x); setCustom(""); }} options={HOURS} />
          <input className={`${ui.input} mt-2`} inputMode="decimal" placeholder="직접 입력 (시간 단위, 예: 2.5)" aria-label="공부한 시간 직접 입력" value={custom} onChange={(e) => setCustom(e.target.value.replace(/[^\d.]/g, ""))} />
        </div>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <span className="text-sm font-medium text-neutral-700">진행률</span>
            <span className="text-base font-semibold tabular-nums">{value}%</span>
          </div>
          <div className="flex items-center gap-3">
            <input type="range" min={0} max={100} step={5} value={value} disabled={fromPages != null || fromReached != null}
              onChange={(e) => { setTouched(true); setProgress(+e.target.value); }} className="h-8 min-w-0 flex-1" aria-label="진행률" />
            <button type="button" disabled={fromPages != null || fromReached != null} aria-pressed={value === 100}
              className={value === 100 ? ui.primary : ui.secondary} onClick={() => { setTouched(true); setProgress(100); }}>
              다 끝냈어요
            </button>
          </div>
          <p className="text-[13px] text-neutral-600">
            기록 전 {Math.round(base * 100)}%
            {!touched && fromPages == null && h > 0 && ` · 예상 ${fmtH(task.estHours)} 중 ${fmtH(h)}이라 ${auto}%로 계산했어요. 다르면 직접 바꿔 주세요.`}
          </p>
        </div>
        {rng ? (
          <div>
            <label className={ui.label} htmlFor="reached">어디까지 봤어요? <span className="font-normal text-neutral-500">({matTitle ?? "자료"} p.{rng.start}–{rng.end})</span></label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-neutral-600">p.</span>
              <input id="reached" className={ui.input} inputMode="numeric" placeholder={`${rng.start}~${rng.end}`} value={reached} onChange={(e) => setReached(e.target.value.replace(/\D/g, ""))} />
              <button type="button" className={ui.secondary} onClick={() => setReached(String(rng.end))}>끝까지</button>
            </div>
          </div>
        ) : task.amount ? (
          <div>
            <label className={ui.label} htmlFor="pages">이번에 본 쪽수 <span className="font-normal text-neutral-500">(전체 {task.amount}쪽, 선택)</span></label>
            <input id="pages" className={ui.input} inputMode="numeric" value={pages} onChange={(e) => setPages(e.target.value.replace(/\D/g, ""))} />
          </div>
        ) : null}
      </div>
      <div className="mt-7 flex gap-2">
        {log && (
          <button className={ui.danger} onClick={() => { if (confirm("이 기록을 지울까요? 진행률도 기록 전으로 돌아가요.")) { removeLog(log.id); onClose(); } }}>삭제</button>
        )}
        <button className={`${ui.primary} flex-1`} onClick={save} disabled={saving || (!h && value / 100 === base)}>{log ? "저장" : "기록하기"}</button>
      </div>
    </Sheet>
  );
}

/** 이 날 공부하기: 공부 항목을 원하는 날짜·시간에 고정한다. */
export function PinSheet({ task, date, today, schedule, onClose }: { task: Task; date: string; today: string; schedule: Schedule; onClose: () => void }) {
  const { subjects, tasks, availability, logs, pins, pin } = useStore();
  const left = Math.max(0.5, Math.ceil((schedule.remaining[task.id] ?? task.estHours) * 2 - 0.1) / 2);
  const current = pins.find((p) => p.taskId === task.id && p.date === date)?.hours;
  const options = [0.5, 1, 1.5, 2, 2.5, 3, 4].filter((x) => x <= left);
  if (!options.includes(left) && left <= 8) options.push(left);
  const [hours, setHours] = useState(current ?? Math.min(left, 1.5));
  const p = { taskId: task.id, date, hours };
  const warnings = useMemo(
    () => pinWarnings({ subjects, tasks, availability, logs, pins, today }, p),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hours, date, subjects, tasks, availability, logs, pins, today],
  );
  const blocked = warnings.some((w) => w.includes("넣을 수 없어요"));
  const sub = subjects.find((s) => s.id === task.subjectId);
  const isToday = date === today;
  return (
    <Sheet title={isToday ? "오늘 공부하기" : `${fmtDay(date)}에 공부하기`} onClose={onClose}>
      <p className="mb-1 text-base"><span className="text-neutral-600">{sub?.shortName} ·</span> {task.title}</p>
      <p className="mb-5 text-sm text-neutral-600">남은 공부 {fmtH(left)} · 이 시간만큼 고정하고 나머지 일정은 다시 짜요.</p>
      <span className={ui.label}>공부할 시간</span>
      <HourChips value={hours} onChange={setHours} options={options} />
      {warnings.length > 0 && (
        <ul className="mt-5 space-y-1.5 rounded-xl bg-amber-50 p-3.5 text-[15px] text-amber-900">
          {warnings.map((w) => <li key={w} className="flex gap-2"><Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />{w}</li>)}
        </ul>
      )}
      <button className={`${ui.primary} mt-7 w-full`} disabled={blocked} onClick={() => { pin(p, isToday ? "오늘 공부에 넣었어요" : `${fmtDay(date)}에 넣었어요`); onClose(); }}>
        {warnings.length && !blocked ? "그래도 " : ""}{isToday ? "오늘 공부하기" : "이 날 공부하기"}
      </button>
    </Sheet>
  );
}

/** 배정된 공부를 다른 날로 옮긴다 (옮긴 날에 고정). */
export function MoveSheet({ task, from, hours, today, onClose }: { task: Task; from: string; hours: number; today: string; onClose: () => void }) {
  const { subjects, tasks, availability, logs, pins, movePin } = useStore();
  const sub = subjects.find((s) => s.id === task.subjectId)!;
  const dates: string[] = [];
  for (let d = today; d < sub.examDate; d = addDays(d, 1)) if (d !== from) dates.push(d);
  const [to, setTo] = useState(dates[0] ?? "");
  const warnings = useMemo(
    () => (to ? pinWarnings({ subjects, tasks, availability, logs, pins: pins.filter((p) => !(p.taskId === task.id && p.date === from)), today }, { taskId: task.id, date: to, hours }) : []),
    [to, subjects, tasks, availability, logs, pins, today, task.id, from, hours],
  );
  return (
    <Sheet title="다른 날로 옮기기" onClose={onClose}>
      <p className="mb-5 text-base"><span className="text-neutral-600">{sub.shortName} ·</span> {task.title} · {fmtH(hours)}</p>
      <label className={ui.label} htmlFor="move-to">옮길 날짜</label>
      <select id="move-to" className={ui.input} value={to} onChange={(e) => setTo(e.target.value)}>
        {dates.map((d) => <option key={d} value={d}>{fmtDay(d)}</option>)}
      </select>
      {warnings.length > 0 && (
        <ul className="mt-4 space-y-1.5 rounded-xl bg-amber-50 p-3.5 text-[15px] text-amber-900">
          {warnings.map((w) => <li key={w} className="flex gap-2"><Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />{w}</li>)}
        </ul>
      )}
      <p className="mt-3 text-sm text-neutral-600">옮긴 날짜에 고정되고, 나머지 일정은 다시 짜요.</p>
      <button className={`${ui.primary} mt-6 w-full`} disabled={!to} onClick={() => { movePin(task.id, from, to, hours); onClose(); }}>옮기기</button>
    </Sheet>
  );
}

/** 공부 항목 고르기 (다른 공부 기록하기 · 이 날 공부 추가하기) */
export function TaskPicker({ title, today, onPick, onClose }: { title: string; today: string; onPick: (t: Task) => void; onClose: () => void }) {
  const { subjects, tasks } = useStore();
  const open = subjects.filter((s) => s.examDate > today).sort((a, b) => a.examDate.localeCompare(b.examDate));
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="space-y-4">
        {open.map((s) => {
          const list = tasks.filter((t) => t.subjectId === s.id && t.doneFraction < 1).sort((a, b) => a.order - b.order);
          if (!list.length) return null;
          return (
            <div key={s.id}>
              <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-neutral-700"><Dot color={s.color} className="h-2 w-2" />{s.shortName}</p>
              <ul>
                {list.map((t) => (
                  <li key={t.id}>
                    <button onClick={() => onPick(t)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-2 py-2 text-left text-[15px] hover:bg-neutral-100">
                      <span>{t.title}</span>
                      <span className="shrink-0 text-sm text-neutral-600">진행률 {Math.round(t.doneFraction * 100)}%</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

/** 오늘 할 공부를 직접 고른다: 고른 항목을 오늘 일정에 고정하고, 나머지는 다시 짠다. */
export function TodayPicker({ today, schedule, onClose, onAddTasks }: { today: string; schedule: Schedule; onClose: () => void; onAddTasks?: () => void }) {
  const { subjects, tasks, pins, availability, commit } = useStore();
  const day = schedule.days.find((d) => d.date === today);
  const open = subjects.filter((s) => s.examDate > today).sort((a, b) => a.examDate.localeCompare(b.examDate));
  const left = (id: string) => Math.max(0.5, Math.ceil((schedule.remaining[id] ?? 0) * 2 - 0.1) / 2);
  // 처음엔 지금 오늘 배정된 항목이 골라져 있다
  const [sel, setSel] = useState<Record<string, number>>(() => Object.fromEntries((day?.slots ?? []).map((s) => [s.taskId, s.hours])));
  const chosen = Object.entries(sel);
  const total = chosen.reduce((a, [, h]) => a + h, 0);
  const subjOf = (id: string) => tasks.find((t) => t.id === id)?.subjectId;
  const subjCount = new Set(chosen.map(([id]) => subjOf(id))).size;
  const capacity = day?.capacity ?? 0;
  const over = total > capacity;
  const [raise, setRaise] = useState(true);
  const toggle = (id: string) => setSel((m) => { const n = { ...m }; if (id in n) delete n[id]; else n[id] = left(id); return n; });

  // 고를 공부 항목이 하나도 없으면 빈 목록 대신 안내만
  const any = open.some((s) => tasks.some((t) => t.subjectId === s.id && t.doneFraction < 1));
  if (!any) return (
    <Sheet title="오늘 할 공부 고르기" onClose={onClose}>
      <StateCard icon="book" title="고를 공부 항목이 없어요" desc="과목에 공부할 단원이나 항목을 먼저 넣으면, 여기서 오늘 할 공부를 고를 수 있어요."
        action={onAddTasks && <button className={ui.primary} onClick={onAddTasks}><Icon name="plus" className="h-4 w-4" />공부 항목 넣으러 가기</button>} />
    </Sheet>
  );

  function apply() {
    const keep = pins.filter((p) => p.date !== today);
    const next = [...keep, ...chosen.map(([taskId, hours]) => ({ taskId, date: today, hours }))];
    const studied = (availability.overrides[today]?.hours ?? capacity) - capacity; // 이미 기록한 시간
    commit("오늘 할 공부를 정했어요", {
      pins: next,
      ...(over && raise && { availability: { ...availability, overrides: { ...availability.overrides, [today]: { hours: total + Math.max(0, studied), note: availability.overrides[today]?.note ?? "" } } } }),
    });
    onClose();
  }

  return (
    <Sheet title="오늘 할 공부 고르기" onClose={onClose}>
      <p className="mb-3 text-sm text-neutral-600">고른 공부는 오늘 일정에 고정되고, 나머지 공부는 다른 날로 다시 짜요.</p>
      <div className="max-h-[50dvh] space-y-3 overflow-y-auto pr-1">
        {open.map((s) => {
          const list = tasks.filter((t) => t.subjectId === s.id && t.doneFraction < 1).sort((a, b) => a.order - b.order);
          if (!list.length) return null;
          return (
            <div key={s.id}>
              <p className="mb-0.5 flex items-center gap-2 text-[13px] font-semibold text-neutral-700"><Dot color={s.color} className="h-2 w-2" />{s.shortName}</p>
              {list.map((t) => {
                const on = t.id in sel;
                return (
                  <div key={t.id} className="flex items-center gap-2 py-0.5">
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" className="h-4 w-4 accent-[#4f46e5]" checked={on} onChange={() => toggle(t.id)} />
                      <span className="truncate">{t.title}</span>
                    </label>
                    {on ? (
                      <input className={`${ui.input} w-20 text-right`} inputMode="decimal" aria-label={`${t.title} 오늘 공부할 시간`} value={sel[t.id]}
                        onChange={(e) => { const v = +e.target.value.replace(/[^\d.]/g, ""); setSel((m) => ({ ...m, [t.id]: Math.min(left(t.id), Math.max(0.5, Math.round(v * 2) / 2 || 0.5)) })); }} />
                    ) : <span className="w-20 text-right text-[13px] text-neutral-400">{fmtH(left(t.id))} 남음</span>}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="mt-4 space-y-2 border-t border-neutral-200 pt-3 text-sm">
        <p>고른 공부 <b className="tabular-nums">{fmtH(total)}</b> · 오늘 공부 가능 {fmtH(capacity)}</p>
        {subjCount > 2 && <p className="text-red-700">하루에 2과목까지만 넣을 수 있어요. 지금 {subjCount}과목이에요.</p>}
        {over && (
          <label className="flex items-center gap-2 text-amber-900">
            <input type="checkbox" className="h-4 w-4 accent-[#4f46e5]" checked={raise} onChange={() => setRaise(!raise)} />
            오늘 공부 가능 시간을 {fmtH(total)}으로 늘리기
          </label>
        )}
        {over && !raise && <p className="text-amber-900">공부 가능 시간을 넘는 만큼은 고정되지 않아요.</p>}
      </div>
      <button className={`${ui.primary} mt-4 w-full`} disabled={subjCount > 2} onClick={apply}>오늘 할 공부로 정하기</button>
    </Sheet>
  );
}
