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
