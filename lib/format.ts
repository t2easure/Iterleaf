import { daysBetween, weekday } from "./scheduler";

const WD = ["일", "월", "화", "수", "목", "금", "토"];

/** 1.5 → "1시간 30분", 0.5 → "30분", 2 → "2시간" */
export function fmtH(h: number) {
  const m = Math.round(h * 60);
  const hh = Math.floor(m / 60), mm = m % 60;
  if (!hh && !mm) return "0분";
  return [hh && `${hh}시간`, mm && `${mm}분`].filter(Boolean).join(" ");
}
/** 달력·주간 칸처럼 아주 좁은 곳용. 30분 단위는 "1.5h", 그 밖에는 소수 대신 분까지: 0.67 → "40분", 1.25 → "1h15", 3.92 → "3h55" */
export function fmtShort(h: number) {
  const m = Math.round(h * 60);
  if (m % 30 === 0) return `${m / 60}h`;
  return m < 60 ? `${m}분` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`;
}
/** 좁은 곳용: 1.5 → "1.5시간", 0.5 → "30분" */
export const fmtMD = (d: string) => `${+d.slice(5, 7)}/${+d.slice(8)}`;
export const wdName = (d: string) => WD[weekday(d)];
export const fmtDayLong = (d: string) => `${+d.slice(5, 7)}월 ${+d.slice(8)}일 ${WD[weekday(d)]}요일`;
export const fmtDay = (d: string) => `${fmtMD(d)} ${WD[weekday(d)]}요일`;
export function dday(today: string, date: string) {
  const n = daysBetween(today, date);
  return n === 0 ? "D-day" : n > 0 ? `D-${n}` : `D+${-n}`;
}
/** 초 → "01:09:30" */
export const fmtClock = (sec: number) => [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), Math.floor(sec % 60)].map((n) => String(n).padStart(2, "0")).join(":");
export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const KIND = { study: "공부", practice: "문제풀이", review: "복습" } as const;
/** 간단한 문자열 해시 (같은 Claude 답변 판별용) */
export const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h >>> 0); };
