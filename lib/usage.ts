// Claude 플랜 사용량: `claude -p --output-format stream-json` 출력에 딸려 오는 rate_limit_event에서 읽는다.
// (문서에 없는 출력이라 없으면 null. 인증 정보는 쓰지 않는다.)
export type UsageWin = { utilization: number; resetsAt: number; status?: string }; // utilization 0~1, resetsAt 초 단위 시각
export type Usage = { at: string; five_hour?: UsageWin; seven_day?: UsageWin };

/** stream-json 출력에서 마지막 rate_limit_event를 찾아 창별 사용률로 바꾼다 */
export function parseUsage(out: string, at = new Date().toISOString()): Usage | null {
  let info: Record<string, unknown> | null = null;
  for (const line of out.split("\n")) {
    if (!line.includes("rate_limit_event")) continue;
    try { const j = JSON.parse(line); if (j?.type === "rate_limit_event" && j.rate_limit_info) info = j.rate_limit_info; } catch { /* 잘린 줄 */ }
  }
  if (!info) return null;
  const win = (w: unknown): UsageWin | undefined => {
    const x = w as Partial<UsageWin> | undefined;
    return x && typeof x.utilization === "number" && typeof x.resetsAt === "number" ? { utilization: x.utilization, resetsAt: x.resetsAt, status: typeof x.status === "string" ? x.status : undefined } : undefined;
  };
  const u = (info.unifiedWindows ?? {}) as Record<string, unknown>;
  const usage: Usage = { at, five_hour: win(u.five_hour), seven_day: win(u.seven_day) };
  // 창 묶음이 없으면 대표 창 하나만이라도
  const one = win(info);
  if (one && (info.rateLimitType === "five_hour" || info.rateLimitType === "seven_day") && !usage[info.rateLimitType]) usage[info.rateLimitType] = one;
  return usage.five_hour || usage.seven_day ? usage : null;
}
