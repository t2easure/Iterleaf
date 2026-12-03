"use client";
import { useState } from "react";
import type { Schedule } from "@/lib/scheduler";
import { useStore } from "@/lib/store";
import { fmtH } from "@/lib/format";
import { Icon } from "./ui";
import { t } from "@/lib/i18n";

const KEY = "study-planner-seen-alerts", CLEARED = "study-planner-cleared-alerts";
const read = (k = KEY): string[] => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } };

/** 같은 경고인지: 시간·분·% 숫자만 바뀐 문구는 같은 경고로 본다 (일정을 조금 바꿀 때마다 다시 뜨지 않게) */
const alertKey = (n: string) => n.replace(/\d+(?:\.\d+)?\s*(?:시간|분|h|m|%)/g, "#").replace(/#(?:\s+#)+/g, "#");

/** 일정 경고: '확인'한 문구는 작은 표시로 접고, '지우기'한 문구는 표시까지 없앤다(오늘·전체 일정 공통). 새 경고가 생기면 다시 펼친다 */
export function useAlerts(schedule: Schedule) {
  const subjects = useStore((s) => s.subjects);
  const short = (id: string) => subjects.find((s) => s.id === id)?.shortName ?? "";
  const alerts = [...schedule.conflicts, ...schedule.shortages.map((x) => `${short(x.subjectId)} ${t("{h} 부족", { h: fmtH(x.hours) })} · ${x.reason}`), ...schedule.notes];
  const [seen, setSeen] = useState<string[]>(read);
  const [reopen, setReopen] = useState(false);
  const keys = alerts.map(alertKey);
  const open = alerts.length > 0 && (reopen || keys.some((k) => !seen.map(alertKey).includes(k)));
  const [cleared, setCleared] = useState<string[]>(() => read(CLEARED));
  // 본 경고는 쌓아 둔다: 잠깐 사라졌다 다시 생겨도 새 경고로 치지 않는다
  const remember = (k: string, old: string[]) => { const v = [...new Set([...old.map(alertKey), ...keys])].slice(-300); localStorage.setItem(k, JSON.stringify(v)); return v; };
  const dismiss = () => { setSeen(remember(KEY, seen)); setReopen(false); };
  const clear = () => { dismiss(); setCleared(remember(CLEARED, cleared)); };
  const chip = !open && keys.some((k) => !cleared.map(alertKey).includes(k));
  return { alerts, open, chip, dismiss, clear, reopen: () => setReopen(true) };
}

export function AlertBox({ a, className = "" }: { a: ReturnType<typeof useAlerts>; className?: string }) {
  if (!a.open) return null;
  return (
    <div className={`animate-fade flex items-start gap-3 rounded-xl bg-[#fbefe9] py-3 pl-4 pr-2 text-[13.5px] text-[#8a3a28] ${className}`}>
      <div className="min-w-0 flex-1 space-y-1">
        {a.alerts.map((n) => <p key={n} className="flex gap-2"><Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />{n}</p>)}
      </div>
      <button aria-label={t("알림 확인")} className="h-7 shrink-0 rounded-md px-2.5 text-[12.5px] font-semibold hover:bg-[#f5ddd5]" onClick={a.dismiss}>{t("확인")}</button>
      <button aria-label={t("알림 지우기")} title={t("알림 지우기")} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-[#f5ddd5]" onClick={a.clear}><Icon name="x" className="h-4 w-4" /></button>
    </div>
  );
}

/** 접혀 있을 때 보이는 작은 표시 */
export function AlertChip({ a }: { a: ReturnType<typeof useAlerts> }) {
  if (!a.chip) return null;
  return (
    <span className="animate-fade flex items-center rounded-full text-[12px] font-semibold text-[#a8402c]">
      <button onClick={a.reopen} className="flex items-center gap-1 rounded-full py-0.5 pl-2 pr-1 transition-colors hover:bg-[#fbefe9]" title={t("일정 알림 보기")}>
        <Icon name="alert" className="h-3.5 w-3.5" />{t("알림")} {a.alerts.length}
      </button>
      <button onClick={a.clear} className="flex h-5 w-5 items-center justify-center rounded-full opacity-60 transition-opacity hover:bg-[#fbefe9] hover:opacity-100" aria-label={t("알림 지우기")} title={t("알림 지우기")}><Icon name="x" className="h-3 w-3" /></button>
    </span>
  );
}
