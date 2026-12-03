import { describe, expect, it } from "vitest";
import { parseUsage } from "./usage";

const ev = (info: object) => JSON.stringify({ type: "rate_limit_event", rate_limit_info: info, uuid: "x" });
describe("parseUsage: claude 출력에서 사용량 읽기", () => {
  it("창 묶음에서 세션·주간을 읽는다", () => {
    const out = [JSON.stringify({ type: "system", subtype: "init" }), ev({ status: "allowed_warning", rateLimitType: "seven_day", utilization: 0.95, resetsAt: 1796256000, unifiedWindows: { five_hour: { utilization: 0.42, resetsAt: 1796247600, status: "allowed" }, seven_day: { utilization: 0.95, resetsAt: 1796256000, status: "allowed_warning" } } }), JSON.stringify({ type: "result" })].join("\n");
    expect(parseUsage(out, "T")).toEqual({ at: "T", five_hour: { utilization: 0.42, resetsAt: 1796247600, status: "allowed" }, seven_day: { utilization: 0.95, resetsAt: 1796256000, status: "allowed_warning" } });
  });
  it("창 묶음이 없으면 대표 창 하나만", () => expect(parseUsage(ev({ status: "allowed", rateLimitType: "five_hour", utilization: 0.1, resetsAt: 1796247600 }), "T")).toEqual({ at: "T", five_hour: { utilization: 0.1, resetsAt: 1796247600, status: "allowed" }, seven_day: undefined }));
  it("이벤트가 없거나 깨졌으면 null", () => { expect(parseUsage('{"type":"result"}\n')).toBeNull(); expect(parseUsage('{"type":"rate_limit_event","rate_limit_info":{"utiliz')).toBeNull(); expect(parseUsage("")).toBeNull(); });
});
