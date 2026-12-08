/**
 * A vertical stack of lists that share one horizontal `position` slot — what
 * the board renders as a single column. Lists are ordered top to bottom.
 */
export interface ListStack<T> {
  /** Stable render key. Positions are unique per stack; null-position lists
   *  (legacy, unpositioned) each get their own stack keyed by their publicId. */
  key: string;
  /** The shared horizontal slot, or null for an unpositioned list. */
  position: string | null;
  lists: T[];
}

/**
 * Group lists into columns. The input is expected ordered by
 * (position, stackPosition), so lists sharing a `position` are adjacent; this
 * walks them in order and starts a new stack whenever the position changes. A
 * null position never groups (each unpositioned list stands alone).
 */
export function groupIntoStacks<
  T extends { publicId: string; position: string | null },
>(lists: T[]): ListStack<T>[] {
  const stacks: ListStack<T>[] = [];
  for (const list of lists) {
    const last = stacks[stacks.length - 1];
    if (last && list.position !== null && last.position === list.position) {
      last.lists.push(list);
    } else {
      stacks.push({
        key: list.position ?? `list:${list.publicId}`,
        position: list.position,
        lists: [list],
      });
    }
  }
  return stacks;
}

/** Minimal rectangle used for drop-intent geometry. */
export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Where a dropped list intends to land, relative to the list it's over.
 * - `stack`: join the anchor's column, above or below it.
 * - `slot`: become its own column, before or after the anchor.
 */
export type ListDropIntent =
  | { kind: "stack"; anchorPublicId: string; place: "above" | "below" }
  | { kind: "slot"; anchorPublicId: string; place: "before" | "after" };

/**
 * Resolve a list drop into an intent. If the dragged list's centre is
 * horizontally over the target it joins that target's stack (above/below by
 * vertical centre); otherwise it lands in the gap beside the target as its own
 * column (before/after by horizontal centre).
 */
export function resolveListDrop(args: {
  draggedPublicId: string;
  targetPublicId: string;
  draggedCenter: { x: number; y: number };
  targetRect: Rect;
}): ListDropIntent | null {
  const { draggedPublicId, targetPublicId, draggedCenter, targetRect } = args;
  if (draggedPublicId === targetPublicId) return null;

  const right = targetRect.left + targetRect.width;
  const overHorizontally =
    draggedCenter.x >= targetRect.left && draggedCenter.x <= right;

  if (overHorizontally) {
    const midY = targetRect.top + targetRect.height / 2;
    return {
      kind: "stack",
      anchorPublicId: targetPublicId,
      place: draggedCenter.y < midY ? "above" : "below",
    };
  }

  return {
    kind: "slot",
    anchorPublicId: targetPublicId,
    place: draggedCenter.x < targetRect.left ? "before" : "after",
  };
}
