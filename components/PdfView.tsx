"use client";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

// 앱이 직접 그리는 PDF 보기: 쪽마다 그림(canvas) 위에 투명한 글자 층을 얹어, 드래그한 글을 앱이 읽을 수 있다.
// 보이는 근처 쪽만 그린다. 쪽 번호(page)가 바뀌면 그 쪽으로 이동한다.
let lib: Promise<typeof import("pdfjs-dist")> | null = null;
const loadLib = () => (lib ??= import("pdfjs-dist").then((m) => {
  m.GlobalWorkerOptions.workerPort = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
  return m;
}));

export function PdfView({ url, page, title, onSelect, onPage, onLoad, onFail }: {
  url: string; page?: number; title: string;
  onSelect: (s: { text: string; x: number; y: number; page: number } | null) => void; // x·y: 감싸는 요소 기준
  onPage?: (p: number) => void; onLoad?: () => void; onFail?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [sizes, setSizes] = useState<{ w: number; h: number }[]>([]);
  const [width, setWidth] = useState(0);
  const [cur, setCur] = useState(1);

  // 파일 열기
  useEffect(() => {
    let dead = false, d: PDFDocumentProxy | null = null;
    (async () => {
      try {
        const pdfjs = await loadLib();
        const data = new Uint8Array(await (await fetch(url.split("#")[0])).arrayBuffer());
        d = await pdfjs.getDocument({ data }).promise;
        const s: { w: number; h: number }[] = [];
        for (let i = 1; i <= d.numPages; i++) { const v = (await d.getPage(i)).getViewport({ scale: 1 }); s.push({ w: v.width, h: v.height }); }
        if (dead) return;
        setDoc(d); setSizes(s); onLoad?.();
      } catch { if (!dead) onFail?.(); }
    })();
    return () => { dead = true; d?.cleanup(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // 폭에 맞춰 그린다
  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width - 24)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  // 쪽 이동 (인용 쪽을 누르거나 메모에서 쪽을 고르면)
  useEffect(() => {
    if (!doc || !page || !box.current) return;
    box.current.querySelector<HTMLElement>(`[data-page="${page}"]`)?.scrollIntoView({ block: "start" });
  }, [doc, page, width]);

  // 지금 보이는 쪽
  const onScroll = () => {
    const el = box.current;
    if (!el) return;
    const mid = el.scrollTop + el.clientHeight / 3;
    let p = 1;
    for (const d of el.querySelectorAll<HTMLElement>("[data-page]")) if (d.offsetTop <= mid) p = +d.dataset.page!;
    if (p !== cur) { setCur(p); onPage?.(p); }
    onSelect(null);
  };

  // 드래그를 끝내면 고른 글 위에 버튼을 띄운다
  const onMouseUp = () => setTimeout(() => {
    const s = window.getSelection(), t = s?.toString().trim() ?? "";
    if (!t || !s?.rangeCount || !box.current?.contains(s.anchorNode)) return onSelect(null);
    const r = s.getRangeAt(0).getBoundingClientRect(), host = box.current.parentElement!.getBoundingClientRect();
    const pageEl = (s.anchorNode instanceof Element ? s.anchorNode : s.anchorNode?.parentElement)?.closest<HTMLElement>("[data-page]");
    onSelect({ text: t, x: r.left - host.left + r.width / 2, y: r.top - host.top, page: Number(pageEl?.dataset.page ?? cur) });
  }, 0);

  return (
    <div ref={box} onScroll={onScroll} onMouseUp={onMouseUp} onMouseDown={() => onSelect(null)} aria-label={`${title} PDF`}
      className="absolute inset-0 overflow-y-auto rounded-xl bg-neutral-200/60 p-3 shadow-soft">
      {doc && width > 0 && sizes.map((s, i) => (
        <PdfPage key={i} doc={doc} n={i + 1} scale={width / s.w} w={s.w} h={s.h} />
      ))}
      {doc && <span className="pointer-events-none sticky bottom-1 left-full float-right rounded-full bg-neutral-900/75 px-2.5 py-1 text-[11.5px] font-semibold tabular-nums text-white">{cur} / {sizes.length}</span>}
    </div>
  );
}

/** 한 쪽: 화면 근처에 오면 그림과 글자 층을 그린다 */
function PdfPage({ doc, n, scale, w, h }: { doc: PDFDocumentProxy; n: number; scale: number; w: number; h: number }) {
  const el = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(n <= 2);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: "800px 0px" });
    if (el.current) io.observe(el.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!near || !el.current) return;
    let dead = false;
    const root = el.current;
    (async () => {
      const pdfjs = await loadLib();
      const p = await doc.getPage(n);
      const vp = p.getViewport({ scale });
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(vp.width * dpr); canvas.height = Math.floor(vp.height * dpr);
      canvas.style.width = `${vp.width}px`; canvas.style.height = `${vp.height}px`;
      await p.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined }).promise;
      if (dead) return;
      const text = document.createElement("div");
      text.className = "textLayer";
      root.replaceChildren(canvas, text);
      await new pdfjs.TextLayer({ textContentSource: p.streamTextContent(), container: text, viewport: vp }).render();
    })().catch(() => {});
    return () => { dead = true; };
  }, [near, doc, n, scale]);
  return (
    <div ref={el} data-page={n} className="pdf-page relative mx-auto mb-3 overflow-hidden rounded-md bg-white shadow-soft"
      style={{ width: w * scale, height: h * scale, ["--total-scale-factor" as string]: scale, ["--scale-factor" as string]: scale, ["--scale-round-x" as string]: "1px", ["--scale-round-y" as string]: "1px" }} />
  );
}
