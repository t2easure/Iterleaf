"use client";
import { useEffect, useState, type ReactNode } from "react";
import { chosenLang, lang, setLang, type Lang } from "@/lib/i18n";
import { Logo } from "./Logo";
import { ui } from "./ui";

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
  return (
    <main className="grid min-h-dvh place-items-center bg-paper p-6">
      <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center animate-rise">
        <Logo className="h-16 w-16" />
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight">Iterleaf</h1>
          <p className="mt-2 text-sm text-neutral-500">언어를 골라 주세요 · Choose your language</p>
        </div>
        <div className="grid w-full grid-cols-2 gap-3">
          <button className={`${ui.primary} h-12 text-base`} onClick={() => pick("ko")}>한국어</button>
          <button className={`${ui.primary} h-12 text-base`} onClick={() => pick("en")}>English</button>
        </div>
        <p className="text-xs text-neutral-400">설정에서 언제든 바꿀 수 있어요 · You can change this anytime in Settings</p>
      </div>
    </main>
  );
}
