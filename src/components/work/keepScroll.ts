// Keep a list's scroll position when you open a chat and come back (Bill, 5 Dec 2026: going back from a
// channel or DM jumped Home to the top or the bottom; Slack returns you to where you were).
import { useCallback, useLayoutEffect, useRef } from "react";

const saved = new Map<string, number>();

export function useKeepScroll<T extends HTMLElement>(key: string) {
  const ref = useRef<T | null>(null);
  const restoring = useRef(true);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const want = saved.get(key) ?? 0;
    restoring.current = true;
    el.scrollTop = want;
    // Rows can arrive a moment later (cached lists re-render, sections expand), which moves the page.
    // Keep putting it back for a short while, until the person scrolls themselves.
    let raf = 0;
    const hold = () => {
      const node = ref.current;
      if (!restoring.current || !node) return;
      if (Math.abs(node.scrollTop - want) > 1) node.scrollTop = want;
      raf = requestAnimationFrame(hold);
    };
    raf = requestAnimationFrame(hold);
    const stop = () => {
      restoring.current = false;
    };
    const t = window.setTimeout(stop, 1500);
    el.addEventListener("touchstart", stop, { passive: true });
    el.addEventListener("wheel", stop, { passive: true });
    return () => {
      window.clearTimeout(t);
      cancelAnimationFrame(raf);
      el.removeEventListener("touchstart", stop);
      el.removeEventListener("wheel", stop);
    };
  }, [key]);

  const onScroll = useCallback(() => {
    const el = ref.current;
    if (el && !restoring.current) saved.set(key, el.scrollTop);
  }, [key]);

  return { ref, onScroll };
}
