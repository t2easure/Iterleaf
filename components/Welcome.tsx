"use client";
import { useStore } from "@/lib/store";
import { canMakeNotes } from "@/lib/notes";
import { AIConnect, aiReady, useAIStatus } from "./AIConnect";
import { Icon, ui } from "./ui";
import type { Tab } from "./App";
import { t } from "@/lib/i18n";

// 단계 한 줄 (컴포넌트 안에서 만들면 다시 그릴 때마다 안쪽 상태가 초기화돼서 밖에 둔다)
const Step = ({ n, done, title, children }: { n: number; done: boolean; title: string; children?: React.ReactNode }) => (
  <li className="flex gap-3">
    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold ${done ? "bg-[#5f9e85] text-white" : "bg-accent text-white"}`}>{done ? <Icon name="check" className="h-3.5 w-3.5" /> : n}</span>
    <div className="min-w-0 flex-1 pt-0.5"><p className={`text-[14.5px] font-semibold ${done ? "text-neutral-400 line-through" : ""}`}>{title}</p>{!done && children}</div>
  </li>
);

/** 처음 쓰는 사람용 안내: AI 연결 → 과목 추가 → 자료로 정리본. 둘 다 끝나면 사라진다 */
export function Welcome({ go }: { go: (t: Tab, sid?: string) => void }) {
  const subjects = useStore((s) => s.subjects);
  const removeSubject = useStore((s) => s.removeSubject);
  const ai = useAIStatus();
  const local = canMakeNotes();
  const aiOk = !local || aiReady(ai.st);
  const mine = subjects.filter((s) => !s.sample);
  const samples = subjects.filter((s) => s.sample);
  if (mine.length && (aiOk || !ai.st)) return null;
  return (
    <section className="animate-rise tile spot space-y-4">
      <div>
        <h2 className="text-[20px] font-bold tracking-[-0.02em]">{t("Iterleaf에 오신 걸 환영해요")}</h2>
        <p className="mt-1 text-[13.5px] text-neutral-500">{t("세 단계만 하면 시험까지 매일 할 공부가 자동으로 짜여요.")}</p>
      </div>
      <ol className="space-y-4">
        {local && (
          <Step n={1} done={aiOk} title={t("AI 연결하기")}>
            <p className="mb-2.5 mt-0.5 text-[13px] text-neutral-500">{t("강의자료로 정리본을 만들고, 공부 시간을 계산하고, 질문에 답해 줄 AI예요. 한 번 연결하면 계속 유지돼요.")}</p>
            <AIConnect {...ai} />
          </Step>
        )}
        <Step n={local ? 2 : 1} done={mine.length > 0} title={t("과목과 시험일 넣기")}>
          <p className="mb-2.5 mt-0.5 text-[13px] text-neutral-500">
            {samples.length ? t("아래에 예시 과목 2개를 넣어 뒀어요. 어떻게 보이는지 둘러본 뒤, 예시를 고쳐서 쓰거나 지우고 내 과목을 넣으세요.") : t("과목 이름, 시험 날짜, 공부할 단원을 넣어요.")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button className={ui.primary} onClick={() => go("subjects", samples[0]?.id)}><Icon name={samples.length ? "pencil" : "plus"} className="h-4 w-4" />{samples.length ? t("예시 고치러 가기") : t("과목 추가하러 가기")}</button>
            {samples.length > 0 && <button className={ui.secondary} onClick={() => confirm(t("예시 과목 2개와 공부 항목을 지울까요?")) && samples.forEach((s) => removeSubject(s.id))}>{t("예시 지우고 새로 넣기")}</button>}
          </div>
        </Step>
        <Step n={local ? 3 : 2} done={false} title={t("강의자료로 정리본 만들기")}>
          <p className="mt-0.5 text-[13px] text-neutral-500">{t("과목 화면의 '정리본 만들기'에 PDF·녹음 전사본을 넣으면 AI가 정리본과 공부 항목을 만들어 줘요.")}</p>
        </Step>
      </ol>
    </section>
  );
}
