import { describe, expect, it } from "vitest";
import { unflattenTables } from "./mdfix";

describe("unflattenTables", () => {
  it("한 줄로 이어 쓴 표를 행으로 나눈다", () => {
    const q = "T1이 다음 순서로 실행됐다. 옳은 설명은? | 시간 | T1 | |---|---| | 1 | lock-X(A) | | 2 | write(A) |";
    expect(unflattenTables(q)).toBe("T1이 다음 순서로 실행됐다. 옳은 설명은?\n| 시간 | T1 |\n| --- | --- |\n| 1 | lock-X(A) |\n| 2 | write(A) |");
  });
  it("빈 칸이 있는 열도 자리를 지킨다", () => {
    expect(unflattenTables("| 순서 | T1 | T2 | |---|---|---| | 1 | read(A) | | | 2 | | write(A) |"))
      .toBe("| 순서 | T1 | T2 |\n| --- | --- | --- |\n| 1 | read(A) |  |\n| 2 |  | write(A) |");
  });
  it("글자 그대로의 \\n을 줄바꿈으로, 정상 표는 그대로", () => {
    const ok = "| a | b |\n|---|---|\n| 1 | 2 |";
    expect(unflattenTables(ok)).toBe(ok);
    expect(unflattenTables("문제\\n| a | b |")).toBe("문제\n| a | b |");
  });
});

import { mathParts } from "./mdfix";
describe("mathParts", () => {
  it("아래·위첨자를 나눈다", () => {
    expect(mathParts("s_a⊗m_a")).toEqual(["s", { sub: "a" }, "⊗m", { sub: "a" }]);
    expect(mathParts("(max(r·v, 0))^sh·s_s")).toEqual(["(max(r·v, 0))", { sup: "sh" }, "·s", { sub: "s" }]);
    expect(mathParts("x^{n+1}, s_{spec}")).toEqual(["x", { sup: "n+1" }, ", s", { sub: "spec" }]);
  });
  it("낱말 속 밑줄은 그대로", () => {
    expect(mathParts("file_name, snake_case")).toEqual(["file_name, snake_case"]);
  });
});
