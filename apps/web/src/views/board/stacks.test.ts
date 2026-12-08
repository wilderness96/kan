import { describe, expect, it } from "vitest";

import type { BoardList } from "./types";
import { groupIntoStacks, resolveListDrop } from "./stacks";

const list = (publicId: string, position: string | null): BoardList =>
  ({
    publicId,
    position,
    stackPosition: null,
    cards: [],
  }) as unknown as BoardList;

describe("groupIntoStacks", () => {
  it("returns no stacks for no lists", () => {
    expect(groupIntoStacks([])).toEqual([]);
  });

  it("gives each distinct position its own stack", () => {
    const stacks = groupIntoStacks([list("a", "p1"), list("b", "p2")]);
    expect(stacks.map((s) => s.lists.map((l) => l.publicId))).toEqual([
      ["a"],
      ["b"],
    ]);
  });

  it("groups consecutive lists that share a position", () => {
    const stacks = groupIntoStacks([
      list("a", "p1"),
      list("b", "p1"),
      list("c", "p2"),
    ]);
    expect(stacks).toHaveLength(2);
    expect(stacks[0]?.key).toBe("p1");
    expect(stacks[0]?.lists.map((l) => l.publicId)).toEqual(["a", "b"]);
    expect(stacks[1]?.lists.map((l) => l.publicId)).toEqual(["c"]);
  });

  it("never groups null-position lists together", () => {
    const stacks = groupIntoStacks([list("a", null), list("b", null)]);
    expect(stacks).toHaveLength(2);
    expect(stacks.map((s) => s.key)).toEqual(["list:a", "list:b"]);
  });

  it("starts a new stack when a position repeats after a gap", () => {
    const stacks = groupIntoStacks([
      list("a", "p1"),
      list("b", "p2"),
      list("c", "p1"),
    ]);
    expect(stacks.map((s) => s.position)).toEqual(["p1", "p2", "p1"]);
  });
});

describe("resolveListDrop", () => {
  const rect = { left: 100, top: 200, width: 300, height: 100 };

  it("returns null when dropping onto itself", () => {
    expect(
      resolveListDrop({
        draggedPublicId: "a",
        targetPublicId: "a",
        draggedCenter: { x: 150, y: 250 },
        targetRect: rect,
      }),
    ).toBeNull();
  });

  it("stacks above when over the top half", () => {
    expect(
      resolveListDrop({
        draggedPublicId: "a",
        targetPublicId: "b",
        draggedCenter: { x: 150, y: 210 },
        targetRect: rect,
      }),
    ).toEqual({ kind: "stack", anchorPublicId: "b", place: "above" });
  });

  it("stacks below when over the bottom half", () => {
    expect(
      resolveListDrop({
        draggedPublicId: "a",
        targetPublicId: "b",
        draggedCenter: { x: 150, y: 290 },
        targetRect: rect,
      }),
    ).toEqual({ kind: "stack", anchorPublicId: "b", place: "below" });
  });

  it("makes a new slot before when left of the target", () => {
    expect(
      resolveListDrop({
        draggedPublicId: "a",
        targetPublicId: "b",
        draggedCenter: { x: 50, y: 250 },
        targetRect: rect,
      }),
    ).toEqual({ kind: "slot", anchorPublicId: "b", place: "before" });
  });

  it("makes a new slot after when right of the target", () => {
    expect(
      resolveListDrop({
        draggedPublicId: "a",
        targetPublicId: "b",
        draggedCenter: { x: 500, y: 250 },
        targetRect: rect,
      }),
    ).toEqual({ kind: "slot", anchorPublicId: "b", place: "after" });
  });
});
