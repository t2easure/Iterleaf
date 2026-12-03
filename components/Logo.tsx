/** Iterleaf 아이콘: 보라 둥근 사각형, 펼친 책, 위에 작은 + (공부할수록 더해진다) */
export const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="228" fill="#5b4fd6"/><g fill="none" stroke="#fff" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"><path d="M512 418c-58-50-150-66-222-46v330c72-20 164-4 222 58 58-62 150-78 222-58V372c-72-20-164-4-222 46z"/><path d="M512 418v342"/><path d="M352 478c34-22 74-26 108-8M672 478c-34-22-74-26-108-8"/></g><path d="M512 214v84M470 256h84" stroke="#c9c2ff" stroke-width="30" stroke-linecap="round"/></svg>`;

export function Logo({ className = "" }: { className?: string }) {
  return <span className={`inline-block ${className}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: LOGO_SVG.replace("<svg ", '<svg width="100%" height="100%" ') }} />;
}
