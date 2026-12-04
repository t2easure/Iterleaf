"use client";
import { useEffect, useRef, useState } from "react";
import { canMakeNotes } from "@/lib/notes";
import { useStore } from "@/lib/store";
import { useEst } from "@/lib/estimate";
import { BrandLoader } from "./States";
import { ui } from "./ui";
import { t } from "@/lib/i18n";

// 켜져 있는 동안 새 버전 받기: 30분마다 확인한다.
// 앱 창을 안 보고 있고 아무것도 돌지 않을 때(정리본·시간 계산·타이머)는 저절로 바꾸고, 보고 있으면 알림만 띄운다.
export function Updater() {
  const [avail, setAvail] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [msg, setMsg] = useState("");
  const [slow, setSlow] = useState(false);
  const info = useRef<{ available: boolean; busy: boolean } | null>(null);

  const idle = () => !useStore.getState().timer && !Object.values(useEst.getState().jobs).some((j) => j.status === "running") && !info.current?.busy;
  const apply = async () => {
    setMsg("");
    const r = await fetch("/api/app", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "update" }) }).catch(() => null);
    if (!r?.ok) { setMsg((await r?.json().catch(() => null))?.error ?? t("지금은 바꾸지 못했어요.")); return; }
    setUpdating(true);
    // 서버가 꺼졌다가 다시 켜지면 새로고침. 끝내 꺼지지 않으면(30초) 그냥 새로고침, 다시 켜지지 않으면(5분) 직접 켜 달라고 안내한다
    let down = false;
    const start = Date.now();
    setTimeout(() => setSlow(true), 5 * 60_000);
    const poll = () => {
      const i = new Image();
      i.onload = () => (down || Date.now() - start > 30_000 ? location.reload() : setTimeout(poll, 1500));
      i.onerror = () => { down = true; setTimeout(poll, 2000); };
      i.src = `/icon.svg?${Date.now()}`;
    };
    setTimeout(poll, 1500);
  };
  const check = async () => {
    const j = await fetch("/api/app").then((r) => r.json()).catch(() => null);
    info.current = j?.update ?? null;
    setAvail(!!j?.update?.available);
    if (j?.update?.available && document.hidden && idle() && !navigator.webdriver) apply();
  };

  useEffect(() => {
    if (!canMakeNotes()) return;
    check();
    const t = setInterval(check, 30 * 60_000);
    const onHide = () => { if (document.hidden && info.current?.available && idle() && !navigator.webdriver) apply(); }; // 자동화 테스트에서는 저절로 바꾸지 않는다
    document.addEventListener("visibilitychange", onHide);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onHide); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (updating) return (
    <div className="animate-fade fixed inset-0 z-[90] grid place-items-center bg-[var(--color-canvas)]/85 backdrop-blur-sm">
      <div className="text-center">
        <div className="mx-auto w-fit"><BrandLoader size={64} /></div>
        <p className="mt-4 text-[17px] font-semibold">{t("새 버전으로 바꾸는 중이에요")}</p>
        <p className="mt-1 text-[13px] text-neutral-500">{t("1~2분 걸려요. 끝나면 저절로 다시 열려요.")}</p>
        {slow && <p className="mx-auto mt-4 max-w-sm text-[13px] text-neutral-600">{t("너무 오래 걸리고 있어요. 앱 폴더의 '시작하기'를 더블클릭해 주세요. 문제가 있으면 창에 이유가 보여요.")}</p>}
      </div>
    </div>
  );
  if (!avail) return null;
  return (
    <div className="animate-rise fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-2xl bg-paper px-4 py-3 shadow-pop ring-1 ring-neutral-900/5">
      <BrandLoader size={28} />
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-semibold">{t("새 버전이 있어요")}</p>
        <p className="text-[12px] text-neutral-500">{msg || t("앱을 잠시 안 볼 때 저절로 바뀌어요.")}</p>
      </div>
      <button className={ui.primary} onClick={apply}>{t("지금 바꾸기")}</button>
    </div>
  );
}
