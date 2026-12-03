"use client";
import { useState } from "react";
import type { Schedule } from "@/lib/scheduler";
import { useStore } from "@/lib/store";
import { fmtH } from "@/lib/format";
import { Icon } from "./ui";
import { t } from "@/lib/i18n";

const KEY = "study-planner-seen-alerts";
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };

/** 일정 경고: '확인'한 문구는 접어 두고(오늘·전체 일정 공통), 새 경고가 생기면 다시 펼친다 */
export function useAlerts(schedule: Schedule) {
  const subjects = useStore((s) => s.subjects);
  const short = (id: string) => subjects.find((s) => s.id === id)?.shortName ?? "";
  const alerts = [...schedule.conflicts, ...schedule.shortages.map((x) => `${short(x.subjectId)} ${t("{h} 부족", { h: fmtH(x.hours) })} · ${x.reason}`), ...schedule.notes];
  const [seen, setSeen] = useState<string[]>(read);
  const [reopen, setReopen] = useState(false);
  const open = alerts.length > 0 && (reopen || alerts.some((n) => !seen.includes(n)));
  const dismiss = () => { setSeen(alerts); setReopen(false); localStorage.setItem(KEY, JSON.stringify(alerts)); };
  return { alerts, open, dismiss, reopen: () => setReopen(true) };
}

export function AlertBox({ a, className = "" }: { a: ReturnType<typeof useAlerts>; className?: string }) {
  if (!a.open) return null;
  return (
    <div className={`animate-fade flex items-start gap-3 rounded-xl bg-[#fbefe9] py-3 pl-4 pr-2 text-[13.5px] text-[#8a3a28] ${className}`}>
      <div className="min-w-0 flex-1 space-y-1">
        {a.alerts.map((n) => <p key={n} className="flex gap-2"><Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />{n}</p>)}
      </div>
      <button aria-label={t("알림 확인")} className="h-7 shrink-0 rounded-md px-2.5 text-[12.5px] font-semibold hover:bg-[#f5ddd5]" onClick={a.dismiss}>{t("확인")}</button>
    </div>
  );
}

/** 접혀 있을 때 보이는 작은 표시 */
export function AlertChip({ a }: { a: ReturnType<typeof useAlerts> }) {
  if (a.open || !a.alerts.length) return null;
  return (
    <button onClick={a.reopen} className="animate-fade flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold text-[#a8402c] transition-colors hover:bg-[#fbefe9]" title={t("일정 알림 보기")}>
      <Icon name="alert" className="h-3.5 w-3.5" />{t("알림")} {a.alerts.length}
    </button>
  );
}
