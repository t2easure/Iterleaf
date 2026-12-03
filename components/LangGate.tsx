"use client";
import { useEffect, useState, type ReactNode } from "react";
import { chosenLang, lang, setLang, type Lang } from "@/lib/i18n";
import { LogoDraw } from "./Logo";

/** 이미 쓰던 사람(예시가 아닌 과목이 있음)은 한국어로 보고 묻지 않는다 */
function hasOwnData() {
  try { return (JSON.parse(localStorage.getItem("study-planner") ?? "{}").state?.subjects ?? []).some((s: { sample?: boolean }) => !s.sample); } catch { return false; }
}

/** 처음 열 때 언어를 고르게 하고, 고른 뒤에는 앱을 그린다 */
export function LangGate({ children }: { children: ReactNode }) {
  const [ask] = useState(() => chosenLang() === null && !hasOwnData());
  useEffect(() => {
    document.documentElement.lang = lang;
    // 서버의 AI 답 언어를 화면 언어에 맞춰 둔다 (다시 설치했거나 다른 곳에서 바꾼 경우)
    if (!ask) void setLang(lang, false);
  }, [ask]);
  if (!ask) return <>{children}</>;
  const pick = (l: Lang) => void setLang(l);
  const opt = (l: Lang, name: string, sub: string, i: number) => (
    <button onClick={() => pick(l)} style={{ animationDelay: `${260 + i * 70}ms` }}
      className="animate-rise group flex flex-col items-start gap-0.5 rounded-2xl bg-paper px-5 py-4 text-left shadow-soft outline-none ring-accent/50 transition-[transform,box-shadow] duration-[var(--dur-s)] ease-[var(--ease-out)] hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-8px_rgba(60,40,160,.35),inset_0_0_0_1.5px_var(--color-accent)] focus-visible:ring-2">
      <span className="text-[17px] font-semibold tracking-tight group-hover:text-accent">{name}</span>
      <span className="text-[12.5px] text-neutral-500">{sub}</span>
    </button>
  );
  return (
    <main className="lang-gate relative isolate grid min-h-dvh place-items-center overflow-hidden bg-surface p-6">
      <div className="aura" style={{ height: "100%", ["--aura" as string]: "var(--color-accent)", ["--aura2" as string]: "#cf7a6d" }} aria-hidden="true" />
      <div className="flex w-full max-w-md flex-col items-center text-center">
        <span className="animate-rise drop-shadow-[0_10px_24px_rgba(91,79,214,.35)]"><LogoDraw size={88} /></span>
        <h1 className="animate-rise mt-6 text-[30px] font-bold tracking-tight" style={{ animationDelay: "80ms" }}>Iterleaf</h1>
        <p className="animate-rise mt-1 text-[13px] font-medium tracking-wide text-neutral-500" style={{ animationDelay: "140ms" }}>Learn. Reflect. Evolve.</p>
        <p className="animate-rise mt-8 text-[14px] text-neutral-600" style={{ animationDelay: "200ms" }}>언어를 골라 주세요 · Choose your language</p>
        <div className="mt-4 grid w-full grid-cols-2 gap-3">
          {opt("ko", "한국어", "Korean", 0)}
          {opt("en", "English", "영어", 1)}
        </div>
        <p className="animate-rise mt-5 text-[12px] text-neutral-400" style={{ animationDelay: "420ms" }}>설정에서 언제든 바꿀 수 있어요 · You can change this anytime in Settings</p>
      </div>
    </main>
  );
}
