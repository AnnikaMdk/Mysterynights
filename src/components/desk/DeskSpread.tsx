"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import { motion, useMotionValue, useReducedMotion } from "motion/react";

/**
 * Laying things on a desk instead of in rows.
 *
 * A desk with every file the same size, in a row under a heading, reads as
 * a web page. These pieces lay the same things out the way they would lie
 * on a real table: files in piles, fanned so each title shows; other things
 * scattered, a little out of line; anything can be picked up and moved, and
 * stays where it was put.
 *
 * Only the layout lives here. What each thing looks like is the theme's own
 * component, passed in as a child.
 */

type Table = {
  ref: RefObject<HTMLDivElement | null>;
  /** The next height to lift a thing to, so the one last touched is on top. */
  lift: () => number;
};

const TableContext = createContext<Table | null>(null);

/** The surface everything can be moved around on. */
export function DeskTable({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const top = useRef(100);
  const lift = useCallback(() => ++top.current, []);
  return (
    <TableContext.Provider value={{ ref, lift }}>
      <div ref={ref} className={className}>
        {children}
      </div>
    </TableContext.Provider>
  );
}

/** A number from 0 to 1 that is always the same for the same id. */
function chance(id: string, salt: number) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

const PLACE_KEY = "desk-place:";

function readPlace(id: string): { x: number; y: number } | null {
  try {
    const raw = window.localStorage.getItem(PLACE_KEY + id);
    if (!raw) return null;
    const p = JSON.parse(raw);
    return typeof p?.x === "number" && typeof p?.y === "number" ? p : null;
  } catch {
    return null;
  }
}

function savePlace(id: string, x: number, y: number) {
  try {
    window.localStorage.setItem(PLACE_KEY + id, JSON.stringify({ x: Math.round(x), y: Math.round(y) }));
  } catch {
    /* Private window or storage off: the desk just forgets. */
  }
}

const FINE = "(pointer: fine)";

/** Whether the main pointer is a mouse or pen. The server says no. */
function usePointerFine() {
  return useSyncExternalStore(
    (change) => {
      const mq = window.matchMedia(FINE);
      mq.addEventListener("change", change);
      return () => mq.removeEventListener("change", change);
    },
    () => window.matchMedia(FINE).matches,
    () => false,
  );
}

/**
 * One thing on the desk that can be picked up.
 *
 * Dragging only on a mouse or pen. On a phone the desk has to scroll, and a
 * finger on a file should open it, not move it.
 */
function Movable({
  id,
  children,
  className,
  style,
  delay = 0,
}: {
  id: string;
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
  delay?: number;
}) {
  const table = useContext(TableContext);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const reduce = useReducedMotion();
  const canDrag = usePointerFine();
  const [z, setZ] = useState<number | null>(null);
  // A drag ends in a click on whatever was under the pointer. That click
  // must not open the file that was just being moved.
  const moved = useRef(false);

  const self = useRef<HTMLDivElement>(null);
  const tableRef = table?.ref;

  // Put it where it was left, and again whenever the table changes size.
  // Motion shifts dragged things itself on a resize, by a share of the old
  // table, which set locks down on top of each other. A place saved on a
  // wide screen is pulled back in on a narrow one.
  useEffect(() => {
    const settle = () => {
      if (moved.current) return;
      const p = readPlace(id);
      x.set(p?.x ?? 0);
      y.set(p?.y ?? 0);
      const el = self.current;
      const on = tableRef?.current;
      if (!p || !el || !on) return;
      requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const t = on.getBoundingClientRect();
        const pull = (lo: number, hi: number, min: number, max: number) =>
          hi > max ? Math.max(max - hi, min - lo) : lo < min ? min - lo : 0;
        const dx = pull(r.left, r.right, t.left, t.right);
        const dy = pull(r.top, r.bottom, t.top, t.bottom);
        // A few pixels over is only the tilt, or the settling animation.
        if (Math.abs(dx) > 24) x.set(p.x + dx);
        if (Math.abs(dy) > 24) y.set(p.y + dy);
      });
    };
    settle();
    const on = tableRef?.current;
    if (!on) return;
    const ro = new ResizeObserver(settle);
    ro.observe(on);
    return () => ro.disconnect();
  }, [id, x, y, tableRef]);

  // Most of these are links, and a browser drags a link or a picture by
  // itself, which cancels ours before it starts.
  useEffect(() => {
    const el = self.current;
    const stop = (e: Event) => e.preventDefault();
    el?.addEventListener("dragstart", stop);
    return () => el?.removeEventListener("dragstart", stop);
  }, []);

  const raise = () => {
    if (table) setZ(table.lift());
  };

  return (
    <motion.div
      ref={self}
      className={className}
      style={{ ...style, x, y, zIndex: z ?? style?.zIndex }}
      initial={reduce ? false : { opacity: 0, scale: 1.06 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, delay, ease: [0.2, 0.7, 0.3, 1] }}
      drag={canDrag}
      dragConstraints={table?.ref}
      dragElastic={0.06}
      dragTransition={{ power: 0.12, timeConstant: 180 }}
      whileDrag={{ scale: 1.04, cursor: "grabbing" }}
      onPointerDown={raise}
      onFocus={raise}
      onDragStart={() => {
        moved.current = true;
      }}
      onDragTransitionEnd={() => {
        savePlace(id, x.get(), y.get());
      }}
      onDragEnd={() => {
        savePlace(id, x.get(), y.get());
        setTimeout(() => {
          moved.current = false;
        }, 0);
      }}
      onClickCapture={(e) => {
        if (moved.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {children}
    </motion.div>
  );
}

export type Laid = { id: string; node: ReactNode };

// Layout effect on the client, so the first paint already fits; the server
// has nothing to measure.
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The measured width of an element, and whether the screen is past Tailwind's
 * `sm` breakpoint, which is where the desk's things grow to full size.
 */
function useWidth(ref: RefObject<HTMLDivElement | null>, fallback: number) {
  const [size, setSize] = useState({ width: fallback, wide: true });
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () =>
      setSize({ width: el.clientWidth, wide: window.matchMedia("(min-width: 640px)").matches });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/**
 * Files in piles. Each pile is fanned downward so the top edge of every
 * file in it shows, and the newest lies on top. As many piles as fit side
 * by side; on a phone, one.
 *
 * `step` is how much of each file shows above the next: enough for its
 * title, which the file components write at the top for this reason.
 */
export function Pile({
  items,
  itemWidth = 240,
  narrowWidth = 216,
  itemHeight = 156,
  step = 64,
  perPile = 5,
}: {
  items: Laid[];
  itemWidth?: number;
  narrowWidth?: number;
  itemHeight?: number;
  step?: number;
  perPile?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { width, wide } = useWidth(ref, 960);
  const w = wide ? itemWidth : narrowWidth;
  const gap = 28;
  const fit = Math.max(1, Math.floor((width + gap) / (w + gap)));
  const size = Math.max(perPile, Math.ceil(items.length / fit));
  const piles = Math.max(1, Math.ceil(items.length / size));
  // Spread the piles over the width they have, rather than packing them left.
  const across = piles > 1 ? Math.min(w + gap * 2, (width - w) / (piles - 1)) : 0;
  const tallest = Math.min(size, items.length);
  const height = (tallest - 1) * step + itemHeight + 28;

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {items.map((it, i) => {
        const pile = Math.floor(i / size);
        const inPile = i % size;
        const left = pile * across + (chance(it.id, 1) - 0.5) * 18;
        const top = inPile * step + (chance(it.id, 2) - 0.5) * 8;
        return (
          <Movable
            key={it.id}
            id={it.id}
            delay={i * 0.05}
            className="absolute"
            style={{ left: Math.max(0, left), top, zIndex: inPile + 1, width: w }}
          >
            {it.node}
          </Movable>
        );
      })}
    </div>
  );
}

/**
 * Things set down one by one: not in a row, each a little higher or lower
 * and a little out of line with the last.
 */
export function Scatter({ items, start = 0 }: { items: Laid[]; start?: number }) {
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-7 gap-y-6 sm:justify-start">
      {items.map((it, i) => (
        <Movable
          key={it.id}
          id={it.id}
          delay={(start + i) * 0.05}
          className="relative"
          style={{
            marginTop: Math.round(chance(it.id, 3) * 30),
            left: Math.round((chance(it.id, 4) - 0.5) * 16),
          }}
        >
          {it.node}
        </Movable>
      ))}
    </div>
  );
}
