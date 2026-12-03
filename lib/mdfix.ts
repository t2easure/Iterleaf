/**
 * AI가 표를 줄바꿈 없이 한 줄로 이어 쓴 경우("문제 | 시간 | T1 | |---|---| | 1 | lock-X(A) |")
 * 행을 다시 나눈다. 행 사이에는 "| |"가 끼어 있어 셀 n개 + 빈 칸 1개씩 끊으면 된다.
 */
export function unflattenTables(text: string): string {
  return text.replace(/\\n/g, "\n").split("\n").map((line) => {
    if (!/\|\s*:?-{2,}:?\s*\|/.test(line) || /^\s*\|.*\|\s*$/.test(line) && !/\|\s+\|\s*:?-{2,}/.test(line)) return line;
    const at = line.indexOf("|");
    const prose = line.slice(0, at).trim();
    const tokens = line.slice(at).trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((x) => x.trim());
    const dash = (x: string) => /^:?-{2,}:?$/.test(x);
    const n = tokens.findIndex(dash) - 1; // 머리 셀 수 (머리 n개, 빈 칸 1개, 그다음 구분선)
    if (n < 1 || tokens[n] !== "" || !tokens.slice(n + 1, 2 * n + 1).every(dash) || (tokens.length + 1) % (n + 1)) return line;
    const rows: string[] = [];
    for (let i = 0; i < tokens.length; i += n + 1) rows.push(`| ${tokens.slice(i, i + n).join(" | ")} |`);
    return [prose, ...rows].filter(Boolean).join("\n");
  }).join("\n");
}

export type MathPart = string | { sub: string } | { sup: string };
// 아래첨자: 한 글자 문자·)·‖ 뒤의 _a, _{..} (file_name 같은 낱말은 건드리지 않게 앞 글자가 한 글자일 때만)
// 위첨자: 문자·숫자·) 뒤의 ^2, ^sh, ^{n+1}
const MATH = /(?<=(?:^|[^A-Za-z])[A-Za-z]|[)\]‖])_(\{[^{}]+\}|[A-Za-z0-9]{1,3})(?![A-Za-z0-9])|(?<=[A-Za-z0-9)\]‖])\^(\{[^{}]+\}|-?[A-Za-z0-9]{1,4})/g;
const unbrace = (x: string) => (x.startsWith("{") ? x.slice(1, -1) : x);

/** 답변 글 속 s_a, x^2, x^{n+1} 를 아래·위첨자 조각으로 나눈다 */
export function mathParts(s: string): MathPart[] {
  const out: MathPart[] = [];
  let at = 0;
  for (const m of s.matchAll(MATH)) {
    if (m.index! > at) out.push(s.slice(at, m.index));
    out.push(m[1] != null ? { sub: unbrace(m[1]) } : { sup: unbrace(m[2]) });
    at = m.index! + m[0].length;
  }
  if (at < s.length) out.push(s.slice(at));
  return out;
}

export type TexPart = string | { tex: string };
// 인라인 수식: $...$ (여는 $ 뒤·닫는 $ 앞이 공백이 아니고, 닫는 $ 뒤가 숫자가 아닐 때만. "$5와 $10" 같은 돈 표기는 그대로), \( ... \)
const TEX = /\$([^$\s](?:[^$]*?[^$\s])?)\$(?!\d)|\\\((.+?)\\\)/g;

/** 한 줄 안의 인라인 수식을 나눈다 */
export function texParts(s: string): TexPart[] {
  const out: TexPart[] = [];
  let at = 0;
  for (const m of s.matchAll(TEX)) {
    if (m.index! > at) out.push(s.slice(at, m.index));
    out.push({ tex: m[1] ?? m[2] });
    at = m.index! + m[0].length;
  }
  if (at < s.length) out.push(s.slice(at));
  return out;
}

/** 블록 수식: $$...$$ 또는 \[...\] 이 lines[i]에서 시작하면 수식과 끝난 줄 번호를 돌려준다 */
export function texBlock(lines: string[], i: number): { tex: string; end: number } | null {
  const l = lines[i].trim();
  const open = l.startsWith("$$") ? "$$" : l.startsWith("\\[") ? "\\[" : null;
  if (!open) return null;
  const close = open === "$$" ? "$$" : "\\]";
  const rest = l.slice(2);
  if (rest.trimEnd().endsWith(close) && rest.trim().length > close.length - 1) return { tex: rest.trimEnd().slice(0, -2).trim(), end: i };
  const body = [rest];
  for (let j = i + 1; j < lines.length; j++) {
    const k = lines[j].indexOf(close);
    if (k >= 0) { body.push(lines[j].slice(0, k)); return { tex: body.join("\n").trim(), end: j }; }
    body.push(lines[j]);
  }
  return null; // 닫히지 않으면 글로 둔다
}
