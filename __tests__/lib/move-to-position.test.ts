import { describe, it, expect } from "vitest";
import moveToPosition from "@/lib/move-to-position";

describe("moveToPosition", () => {
  const items = ["Drive", "Head", "Thread", "Length"];

  it.each([
    ["up one place", 2, 1, ["Drive", "Thread", "Head", "Length"]],
    ["down one place", 1, 2, ["Drive", "Thread", "Head", "Length"]],
    ["to the start", 3, 0, ["Length", "Drive", "Head", "Thread"]],
    ["to the end", 0, 3, ["Head", "Thread", "Length", "Drive"]],
    ["to where it already is", 1, 1, ["Drive", "Head", "Thread", "Length"]],
    ["past the end, to the end", 1, 99, ["Drive", "Thread", "Length", "Head"]],
    ["before the start, to the start", 2, -1, ["Thread", "Drive", "Head", "Length"]],
  ])("moves an item %s", (_, index, target, expected) => {
    expect(moveToPosition(items, index, target)).toEqual(expected);
  });

  it("leaves the original list unchanged", () => {
    moveToPosition(items, 0, 3);
    expect(items).toEqual(["Drive", "Head", "Thread", "Length"]);
  });
});
