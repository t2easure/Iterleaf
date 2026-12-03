import { describe, expect, it } from "vitest";
import { fmtShort } from "./format";

describe("fmtShort: 좁은 칸의 시간 표기", () => {
  it("30분 단위는 h로", () => { expect(fmtShort(0.5)).toBe("0.5h"); expect(fmtShort(1)).toBe("1h"); expect(fmtShort(1.5)).toBe("1.5h"); expect(fmtShort(8)).toBe("8h"); expect(fmtShort(0)).toBe("0h"); });
  it("그 밖에는 소수 대신 분까지", () => { expect(fmtShort(0.67)).toBe("40분"); expect(fmtShort(1.25)).toBe("1h15"); expect(fmtShort(3.92)).toBe("3h55"); expect(fmtShort(2.1)).toBe("2h06"); });
  it("반올림해서 30분 단위가 되면 h로", () => expect(fmtShort(1.4999)).toBe("1.5h"));
});
