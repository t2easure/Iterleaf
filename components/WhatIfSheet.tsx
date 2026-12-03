"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useSide } from "@/lib/side";
import { extraReview } from "@/lib/session";
import { fmtH } from "@/lib/format";
import { availabilityWith, NO_CHANGE, simulate, type WhatIf } from "@/lib/whatif";
import { Sheet, ui } from "./ui";
import { t } from "@/lib/i18n";

/** 만약에: 쉬거나 시간을 바꾸면 시험까지 다 할 수 있는지 미리 본다. 적용 전에는 일정을 바꾸지 않는다 */
export function WhatIfSheet({ today, onClose }: { today: string; onClose: () => void }) {
  const { subjects, tasks, availability, logs, pins, commit } = useStore();
  const { wrong, memos } = useSide();
  const [w, setW] = useState<WhatIf>(NO_CHANGE);
  const input = useMemo(() => ({ subjects, tasks, availability, logs, pins, today, extraReview: extraReview(wrong, memos) }), [subjects, tasks, availability, logs, pins, today, wrong, memos]);
  const r = useMemo(() => simulate(input, w), [input, w]);
  const changed = JSON.stringify(w) !== JSON.stringify(NO_CHANGE);
  const timeChanged = w.restToday || w.weekday !== 0 || w.weekend !== 0;

  const step = (k: "weekday" | "weekend", label: string, base: number) => (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[14px]">{label} <span className="text-neutral-500">{t("(지금 {h})", { h: fmtH(base) })}</span></span>
      <span className="flex items-center gap-1">
        <button className={ui.icon} aria-label={t("{label} 30분 줄이기", { label })} disabled={base + w[k] <= 0} onClick={() => setW({ ...w, [k]: w[k] - 0.5 })}>−</button>
        <span className="w-16 text-center text-[14px] font-semibold tabular-nums">{w[k] === 0 ? t("그대로") : `${w[k] > 0 ? "+" : "−"}${fmtH(Math.abs(w[k]))}`}</span>
        <button className={ui.icon} aria-label={t("{label} 30분 늘리기", { label })} disabled={w[k] >= 6} onClick={() => setW({ ...w, [k]: w[k] + 0.5 })}>+</button>
      </span>
    </div>
  );

  const subs = subjects.filter((s) => s.examDate > today).sort((a, b) => a.examDate.localeCompare(b.examDate));
  const verdict = (o: typeof r.now) => (o.totalShort > 0 ? t("{h} 부족", { h: fmtH(o.totalShort) }) : t("{h} 여유", { h: fmtH(o.spare) }));

  return (
    <Sheet title={t("만약에")} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-[13px] text-neutral-500">{t("조건을 바꿔 보면 시험까지 다 할 수 있는지 바로 계산해요. 적용하기 전에는 일정이 바뀌지 않아요.")}</p>
        <div className="space-y-2 rounded-2xl bg-surface p-4">
          <label className="flex items-center justify-between gap-2 text-[14px]">
            {t("오늘 쉬기")}
            <input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={w.restToday} onChange={(e) => setW({ ...w, restToday: e.target.checked })} />
          </label>
          {step("weekday", t("평일 하루"), availability.weekday)}
          {step("weekend", t("주말 하루"), availability.weekend)}
          <label className="block pt-1">
            <span className="flex justify-between text-[14px]">{t("공부 속도 (예상 대비)")}<span className="font-semibold tabular-nums">{Math.round(w.speed * 100)}%</span></span>
            <input type="range" min={50} max={150} step={10} value={Math.round(w.speed * 100)} onChange={(e) => setW({ ...w, speed: Number(e.target.value) / 100 })}
              aria-label={t("공부 속도 (예상 대비)")} className="mt-1 w-full accent-[var(--color-accent)]" />
          </label>
        </div>

        <div aria-live="polite" className={`rounded-2xl px-4 py-3 ${r.then.totalShort > 0 ? "bg-[#fbebe7] text-[#8a3424]" : "bg-accent-soft/60 text-accent-strong"}`}>
          <p className="text-[12.5px] font-semibold opacity-80">{t("시험까지")}</p>
          <p className="text-[20px] font-bold tracking-tight tabular-nums">
            {changed && <span className="mr-2 text-[15px] font-medium line-through opacity-60">{verdict(r.now)}</span>}{verdict(r.then)}
          </p>
        </div>

        {subs.some((s) => r.now.short[s.id] || r.then.short[s.id]) && (
          <ul className="space-y-1 text-[14px]">
            {subs.filter((s) => r.now.short[s.id] || r.then.short[s.id]).map((s) => (
              <li key={s.id} className="flex justify-between gap-2">
                <span>{s.shortName}</span>
                <span className="tabular-nums text-neutral-600">{fmtH(r.now.short[s.id] ?? 0)} → <b className="text-neutral-900">{fmtH(r.then.short[s.id] ?? 0)}</b> {t("부족")}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {changed && <button className={ui.ghost} onClick={() => setW(NO_CHANGE)}>{t("처음으로")}</button>}
          <button className={`${ui.primary} ml-auto`} disabled={!timeChanged}
            onClick={() => { commit(t("만약에 적용"), { availability: availabilityWith(availability, w, today) }); onClose(); }}>{t("이 시간으로 적용")}</button>
        </div>
        <p className="text-[12px] text-neutral-500">{t("적용하면 시간 설정만 바뀌어요. 공부 속도는 가정이라 적용되지 않아요. 바뀐 일정은 '되돌리기'로 되돌릴 수 있어요.")}</p>
      </div>
    </Sheet>
  );
}
