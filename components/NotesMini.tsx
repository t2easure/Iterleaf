"use client";
import { useEffect, useState } from "react";
import { canMakeNotes, listNoteJobs, type NoteJob } from "@/lib/notes";
import { Icon } from "./ui";

const DONE_SHOW = 10 * 60_000; // 끝난 정리본도 10분 동안은 "완성"으로 보여 준다

/** 왼쪽 바: 지금 만들어지는 정리본 (과목·경과·쓴 분량) */
export function NotesMini({ onOpen }: { onOpen: (subjectId: string) => void }) {
  const [jobs, setJobs] = useState<NoteJob[]>([]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!canMakeNotes()) return;
    const load = () => listNoteJobs().then(setJobs).catch(() => {});
    load();
    const poll = setInterval(load, 5000), tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(poll); clearInterval(tick); };
  }, []);
  const shown = jobs.filter((j) => j.status === "running" || (j.status === "done" && j.finishedAt && now - Date.parse(j.finishedAt) < DONE_SHOW));
  if (!shown.length) return null;
  return (
    <div className="mb-3 mt-4 space-y-1.5">
      <p className="px-1 text-[12px] text-neutral-500">정리본 {shown.some((j) => j.status === "running") ? "만드는 중" : "완성"}</p>
      {shown.map((j) => {
        const run = j.status === "running";
        const sec = Math.max(0, Math.floor((now - Date.parse(j.createdAt)) / 1000));
        const kb = Math.round((j.progress?.bytes ?? 0) / 1024);
        const fresh = j.progress?.at && now - Date.parse(j.progress.at) < 60_000;
        return (
          <button key={j.id} onClick={() => onOpen(j.subjectId)} title={`${j.shortName} 정리본 만들기 열기`} className="animate-rise block w-full rounded-[10px] bg-paper/70 px-2.5 py-2 text-left shadow-soft transition-colors hover:bg-paper">
            <span className="flex items-center gap-1.5 text-[12.5px]">
              {run ? <span className="animate-breathe h-1.5 w-1.5 shrink-0 rounded-full bg-accent" /> : <Icon name="check" className="h-3.5 w-3.5 shrink-0 text-accent" />}
              <span className="min-w-0 flex-1 truncate font-medium" title={j.title}>{j.title}</span>
            </span>
            {run ? (
              <>
                <span className="relative mt-1.5 block h-1 overflow-hidden rounded-full bg-neutral-200">
                  <span className="note-flow absolute inset-y-0 left-0 w-1/3 rounded-full bg-accent" />
                </span>
                <span className="mt-1 flex justify-between text-[11px] tabular-nums text-neutral-500">
                  <span>{!kb ? "자료 읽는 중" : fresh ? "쓰는 중" : "다듬는 중"}</span>
                  <span>{Math.floor(sec / 60)}분{kb ? <> · <span key={kb} className="animate-pop inline-block">{kb}KB</span></> : null}</span>
                </span>
              </>
            ) : <span className="mt-0.5 block pl-5 text-[11px] text-neutral-500">완성 · 자료함에 들어갔어요</span>}
          </button>
        );
      })}
    </div>
  );
}
