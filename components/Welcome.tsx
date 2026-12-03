"use client";
import { useStore } from "@/lib/store";
import { canMakeNotes } from "@/lib/notes";
import { AIConnect, aiReady, useAIStatus } from "./AIConnect";
import { Icon, ui } from "./ui";
import type { Tab } from "./App";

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
  const ai = useAIStatus();
  const local = canMakeNotes();
  const aiOk = !local || aiReady(ai.st);
  if (subjects.length && (aiOk || !ai.st)) return null;
  return (
    <section className="animate-rise tile spot space-y-4">
      <div>
        <h2 className="text-[20px] font-bold tracking-[-0.02em]">Iterleaf에 오신 걸 환영해요</h2>
        <p className="mt-1 text-[13.5px] text-neutral-500">세 단계만 하면 시험까지 매일 할 공부가 자동으로 짜여요.</p>
      </div>
      <ol className="space-y-4">
        {local && (
          <Step n={1} done={aiOk} title="AI 연결하기">
            <p className="mb-2.5 mt-0.5 text-[13px] text-neutral-500">강의자료로 정리본을 만들고, 공부 시간을 계산하고, 질문에 답해 줄 AI예요. 한 번 연결하면 계속 유지돼요.</p>
            <AIConnect {...ai} />
          </Step>
        )}
        <Step n={local ? 2 : 1} done={subjects.length > 0} title="과목과 시험일 넣기">
          <p className="mb-2.5 mt-0.5 text-[13px] text-neutral-500">과목 이름, 시험 날짜, 공부할 단원을 넣어요.</p>
          <button className={ui.primary} onClick={() => go("subjects")}><Icon name="plus" className="h-4 w-4" />과목 추가하러 가기</button>
        </Step>
        <Step n={local ? 3 : 2} done={false} title="강의자료로 정리본 만들기">
          <p className="mt-0.5 text-[13px] text-neutral-500">과목 화면의 &apos;정리본 만들기&apos;에 PDF·녹음 전사본을 넣으면 AI가 정리본과 공부 항목을 만들어 줘요.</p>
        </Step>
      </ol>
    </section>
  );
}
