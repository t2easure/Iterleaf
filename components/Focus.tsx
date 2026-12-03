"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useSide } from "@/lib/side";
import { openMaterial } from "@/lib/files";
import { fmtClock } from "@/lib/format";
import { useNow } from "./Timer";
import { Dot, Icon, PlayStop, type IconName } from "./ui";
import type { Tab } from "./App";
import { t } from "@/lib/i18n";

const POMO = 25, REST = 5; // 분
// 집중한 시간이 흐르는 게 보이도록 25분마다 바뀌는 하늘색
const SKY = [{ name: "새벽", c: "#f2dce8" }, { name: "아침", c: "#dbe9f7" }, { name: "한낮", c: "#d7efe6" }, { name: "노을", c: "#f7d9c4" }, { name: "저녁", c: "#dcd5f3" }];

/** 집중 모드: 타이머가 도는 동안 지금 할 공부와 시간만 남긴다. 뽀모도로는 화면 안내만(소리 없음). */
export function FocusOverlay({ today }: { today: string }) {
  const focus = useSide((s) => s.focus);
  const { timer, subjects, tasks, logs, stopTimer } = useStore();
  const now = useNow(!!timer && focus);
  const [pomo, setPomo] = useState(() => typeof localStorage !== "undefined" && localStorage.getItem("study-planner-pomo") === "1");
  useEffect(() => { if (focus && !timer) useSide.setState({ focus: false }); }, [focus, timer]);
  if (!focus || !timer) return null;
  const s = subjects.find((x) => x.id === timer.subjectId);
  const task = tasks.find((x) => x.id === timer.taskId);
  const sec = Math.max(0, (now - timer.startedAt) / 1000);
  const todaySec = logs.filter((l) => l.date === today).reduce((a, l) => a + l.hoursSpent * 3600, 0) + sec;
  const cyc = (POMO + REST) * 60, inCyc = sec % cyc, resting = pomo && inCyc >= POMO * 60;
  const left = resting ? cyc - inCyc : POMO * 60 - inCyc;
  const color = s?.color ?? "#5b4fd6";
  const phase = SKY[Math.floor(sec / 60 / 25) % SKY.length];
  return (
    <div role="dialog" data-focus aria-label={t("집중 모드")} className="animate-fade fixed inset-0 z-[70] grid place-items-center transition-[background-color] duration-[8000ms]"
      style={{ backgroundColor: `color-mix(in srgb, ${phase.c} 55%, var(--color-canvas))` }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(1100px 650px at 50% 38%, color-mix(in srgb, ${color} 20%, transparent), transparent 70%)` }} />
      <p className="absolute left-6 top-6 text-[12.5px] font-medium text-neutral-500">{t(phase.name)} · {t("25분마다 하늘이 바뀌어요")}</p>
      <button onClick={() => useSide.setState({ focus: false })} className="absolute right-6 top-5 flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13.5px] font-medium text-neutral-600 hover:bg-white/60">
        <Icon name="x" className="h-4 w-4" />{t("나가기")} <kbd className="ml-1 rounded bg-white/70 px-1.5 text-[11px] text-neutral-500">Esc</kbd>
      </button>
      <div className="animate-rise relative flex flex-col items-center text-center">
        <p className="flex items-center gap-2 text-[15px] font-semibold" style={{ color: `color-mix(in srgb, ${color} 70%, var(--ink))` }}><Dot color={color} />{s?.name}</p>
        <h2 className="mt-2 max-w-[80vw] text-[30px] font-bold tracking-[-0.03em]">{task?.title}</h2>
        <p className="mt-8 text-[96px] font-[650] leading-none tabular-nums tracking-[-0.045em]">{fmtClock(sec)}</p>
        <p className="mt-4 text-[14px] text-neutral-500">{t("오늘 합계")} <span className="font-semibold tabular-nums text-neutral-700">{fmtClock(todaySec)}</span></p>
        {pomo && (
          <p key={String(resting)} className={`animate-pop mt-5 rounded-full px-4 py-1.5 text-[14px] font-semibold ${resting ? "bg-[#e6f2ea] text-[#24603f]" : "bg-white/70 text-neutral-700"}`}>
            {resting ? t("쉬는 시간 · {time} 뒤 다시 집중", { time: fmtClock(left) }) : t("휴식까지 {time}", { time: fmtClock(left) })}
          </p>
        )}
        <div className="mt-9 flex items-center gap-3">
          <button onClick={() => stopTimer(today)} aria-label={t("타이머 멈추기")} className="grid h-16 w-16 place-items-center rounded-full text-white shadow-pop transition-transform hover:scale-105 active:scale-95" style={{ background: color }}>
            <PlayStop on className="h-6 w-6" />
          </button>
          <button onClick={() => { const v = !pomo; setPomo(v); localStorage.setItem("study-planner-pomo", v ? "1" : "0"); }} aria-pressed={pomo}
            className={`h-10 rounded-full px-4 text-[13.5px] font-medium transition-colors ${pomo ? "bg-neutral-900 text-white" : "bg-white/70 text-neutral-700 hover:bg-white"}`}>
            {t("뽀모도로")} {POMO}/{REST}
          </button>
        </div>
      </div>
    </div>
  );
}

type Group = "화면" | "동작" | "과목" | "공부 항목" | "자료";
type Item = { id: string; label: string; hint?: string; icon: IconName; color?: string; group: Group; run: () => void };
const GROUPS: Group[] = ["화면", "동작", "과목", "공부 항목", "자료"];

/** 찾은 글자를 굵게 */
function Hi({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const low = text.toLowerCase(), marks = Array(text.length).fill(false);
  for (const w of words) { let k = low.indexOf(w); while (k >= 0) { for (let j = k; j < k + w.length; j++) marks[j] = true; k = low.indexOf(w, k + 1); } }
  const out: React.ReactNode[] = [];
  let cur = "", on = marks[0];
  [...text].forEach((ch, k) => { if (marks[k] !== on) { out.push(on ? <b key={k} className="font-bold text-accent">{cur}</b> : cur); cur = ""; on = marks[k]; } cur += ch; });
  out.push(on ? <b key="e" className="font-bold text-accent">{cur}</b> : cur);
  return <>{out}</>;
}

/** ⌘K 검색 창: 화면·과목·공부 항목·자료·동작을 한 곳에서. 결과는 종류별로 묶고, 찾은 글자를 강조한다 */
export function CommandPalette({ go, today }: { go: (t: Tab, sid?: string) => void; today: string }) {
  const open = useSide((s) => s.palette);
  const { subjects, tasks, materials, timer } = useStore();
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { if (open) { setQ(""); setI(0); setTimeout(() => input.current?.focus(), 0); } }, [open]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-k="${i}"]`)?.scrollIntoView({ block: "nearest" }); }, [i]);
  const close = () => useSide.setState({ palette: false });
  const items = useMemo<Item[]>(() => {
    const sub = (id: string) => subjects.find((s) => s.id === id);
    return [
      ...([["dashboard", "오늘", "today"], ["plan", "전체 일정", "calendar"], ["subjects", "과목", "book"], ["records", "공부 기록", "clock"], ["settings", "설정", "settings"]] as const)
        .map(([k, label, icon]) => ({ id: "tab-" + k, label: t(label), icon, group: "화면" as const, run: () => go(k) })),
      { id: "chat", label: t("과목 질문하기"), hint: "⌘J", icon: "chat" as const, group: "동작" as const, run: () => useSide.getState().toggleChat(true) },
      { id: "viewer", label: t("자료 보기"), icon: "file" as const, group: "동작" as const, run: () => useSide.getState().show("viewer") },
      { id: "plan", label: t("AI로 계획 조정"), icon: "sparkles" as const, group: "동작" as const, run: () => useSide.setState({ planOpen: true, planUnread: false }) },
      ...(timer ? [{ id: "focus", label: t("집중 모드"), hint: "F", icon: "moon" as const, group: "동작" as const, run: () => useSide.setState({ focus: true }) }] : []),
      ...subjects.map((s) => ({ id: "s-" + s.id, label: s.name, hint: s.shortName, icon: "book" as const, color: s.color, group: "과목" as const, run: () => go("subjects", s.id) })),
      ...tasks.map((t) => ({ id: "t-" + t.id, label: t.title, hint: sub(t.subjectId)?.shortName, icon: "check" as const, color: sub(t.subjectId)?.color, group: "공부 항목" as const, run: () => go("subjects", t.subjectId) })),
      ...materials.filter((m) => m.type === "file").map((m) => ({ id: "m-" + m.id, label: m.title, hint: sub(m.subjectId)?.shortName, icon: "file" as const, color: sub(m.subjectId)?.color, group: "자료" as const, run: () => openMaterial(m) })),
    ];
  }, [subjects, tasks, materials, timer, go]);
  if (!open) return null;
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  // 검색어가 없으면 화면·동작·과목만, 있으면 전부에서 종류마다 최대 5개
  const shown = GROUPS.flatMap((g) => items.filter((x) => x.group === g && (words.length ? words.every((w) => `${x.label} ${x.hint ?? ""}`.toLowerCase().includes(w)) : ["화면", "동작", "과목"].includes(g))).slice(0, words.length ? 5 : 8));
  const pick = (x?: Item) => { if (!x) return; close(); x.run(); };
  return (
    <div className="palette-backdrop fixed inset-0 z-[80] flex justify-center bg-neutral-900/25 pt-[13vh] backdrop-blur-[6px]" onMouseDown={close}>
      <div role="dialog" aria-label={t("검색")} onMouseDown={(e) => e.stopPropagation()} className="palette-panel h-fit w-[600px] max-w-[92vw] overflow-hidden rounded-[20px] bg-paper shadow-pop ring-1 ring-neutral-900/5">
        <div className="flex items-center gap-3 px-5">
          <Icon name="sparkles" className="h-[18px] w-[18px] text-accent" />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder={t("과목, 공부 항목, 자료, 화면 이동…")} aria-label={t("검색어")}
            className="h-14 flex-1 bg-transparent text-[16px] outline-none placeholder:text-neutral-400"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setI((v) => Math.min(v + 1, shown.length - 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setI((v) => Math.max(v - 1, 0)); }
              else if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); pick(shown[i]); }
              else if (e.key === "Escape") close();
            }} />
          <kbd className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-500">Esc</kbd>
        </div>
        <ul ref={list} className="max-h-[52vh] overflow-y-auto border-t border-neutral-200/70 px-2 pb-2">
          {shown.map((x, k) => (
            <li key={x.id}>
              {(k === 0 || shown[k - 1].group !== x.group) && <p className="px-3 pb-1 pt-3 text-[11.5px] font-semibold tracking-[0.02em] text-neutral-400">{t(x.group)}</p>}
              <button data-k={k} onMouseMove={() => k !== i && setI(k)} onClick={() => pick(x)}
                className={`relative flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[14px] transition-colors duration-[var(--dur-xs)] ${k === i ? "bg-accent-soft text-neutral-900" : "text-neutral-700"}`}>
                {k === i && <span aria-hidden="true" className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-accent" />}
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: x.color ? `color-mix(in srgb, ${x.color} 16%, transparent)` : "var(--color-surface)", color: x.color ?? "var(--color-neutral-500)" }}>
                  <Icon name={x.icon} className="h-[15px] w-[15px]" />
                </span>
                <span className="min-w-0 flex-1 truncate"><Hi text={x.label} words={words} /></span>
                {x.hint && <span className="shrink-0 text-[12px] text-neutral-400">{x.hint}</span>}
                <span className={`shrink-0 text-[12px] text-accent transition-opacity duration-[var(--dur-xs)] ${k === i ? "opacity-100" : "opacity-0"}`} aria-hidden="true">↵</span>
              </button>
            </li>
          ))}
          {!shown.length && (
            <li className="flex flex-col items-center gap-1.5 px-3 py-10 text-center">
              <Icon name="sparkles" className="h-5 w-5 text-neutral-300" />
              <p className="text-[14px] font-semibold text-neutral-700">{t("‘{q}’에 맞는 게 없어요", { q })}</p>
              <p className="text-[12.5px] text-neutral-500">{t("과목 이름이나 공부 항목의 일부만 적어도 찾아요.")}</p>
            </li>
          )}
        </ul>
        <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-neutral-200/70 bg-surface/60 px-5 py-2.5 text-[11.5px] text-neutral-500">
          {[["↑↓", "이동"], ["↵", "열기"], ["Space", "타이머"], ["⌘J", "질문"], ["F", "집중"]].map(([k, l]) => <span key={k} className="flex items-center gap-1.5"><kbd className="rounded-md bg-paper px-1.5 py-0.5 font-sans text-[11px] font-medium text-neutral-600 shadow-soft">{k}</kbd>{t(l)}</span>)}
        </p>
      </div>
    </div>
  );
}

/** 전역 단축키: 입력 칸에서는 동작하지 않는다 */
export function useShortcuts(today: string, firstTask: () => { taskId: string; subjectId: string } | undefined) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.closest("input, textarea, select, [contenteditable=true]");
      const side = useSide.getState(), st = useStore.getState();
      if (e.key === "Escape") { if (side.palette) useSide.setState({ palette: false }); else if (side.focus) useSide.setState({ focus: false }); return; }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); useSide.setState({ palette: !side.palette }); return; }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") { e.preventDefault(); side.toggleChat(); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || side.palette || document.querySelector('[role="dialog"]:not([data-focus])')) return;
      if (e.code === "Space" && !el.closest("button")) {
        e.preventDefault();
        if (st.timer) st.stopTimer(today);
        else { const f = firstTask(); if (f) st.startTimer(f.taskId, f.subjectId, today); }
      } else if (e.key.toLowerCase() === "f" && st.timer) useSide.setState({ focus: !side.focus });
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [today, firstTask]);
}
