import { useEffect, useRef } from "react";
import { useT } from "../../lib/useT";

interface Props {
  /** "col" = a vertical bar that resizes widths; "row" = a horizontal bar that resizes heights */
  axis: "col" | "row";
  /** current size (px) of the pane being resized — used as the drag origin */
  size: number;
  /** +1 if dragging right/down grows the pane, -1 if it shrinks it */
  dir: 1 | -1;
  min: number;
  max: number;
  onResize: (px: number) => void;
  onReset: () => void;
  label: string;
}

/** Small pointer + keyboard accessible resize handle. Hidden below the `lg` breakpoint. */
export default function Splitter({ axis, size, dir, min, max, onResize, onReset, label }: Props) {
  const { t } = useT();
  const cleanupRef = useRef<(() => void) | null>(null);
  const clamp = (n: number) => Math.round(Math.min(max, Math.max(min, n)));
  const isCol = axis === "col";

  // Clean up any active drag listeners on unmount
  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Primary button only
    if (e.button !== 0) return;
    e.preventDefault();
    cleanupRef.current?.();

    const startPos = isCol ? e.clientX : e.clientY;
    const startSize = size;
    document.body.style.userSelect = "none";

    const onPointerMove = (ev: PointerEvent) => {
      // Button no longer held (release was missed)
      if (ev.pointerType === "mouse" && (ev.buttons & 1) === 0) {
        cleanup();
        return;
      }
      const d = ((isCol ? ev.clientX : ev.clientY) - startPos) * dir;
      const next = clamp(startSize + d);
      onResize(next);
    };

    const cleanup = () => {
      document.body.style.userSelect = "";
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", cleanup);
      window.removeEventListener("pointercancel", cleanup);
      cleanupRef.current = null;
    };

    cleanupRef.current = cleanup;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", cleanup);
    window.addEventListener("pointercancel", cleanup);
  };

  return (
    <div
      role="separator"
      aria-orientation={isCol ? "vertical" : "horizontal"}
      aria-label={label}
      aria-valuenow={size}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      data-tooltip={t("split.title")}
      className={`group relative hidden shrink-0 touch-none select-none outline-none lg:block ${isCol ? "w-3 cursor-col-resize" : "h-3 cursor-row-resize"}`}
      onPointerDown={handlePointerDown}
      onDoubleClick={onReset}
      onKeyDown={(e) => {
        const grow = isCol ? "ArrowRight" : "ArrowDown";
        const shrink = isCol ? "ArrowLeft" : "ArrowUp";
        if (e.key !== grow && e.key !== shrink) return;
        e.preventDefault();
        onResize(clamp(size + (e.key === grow ? 1 : -1) * dir * (e.shiftKey ? 64 : 16)));
      }}
    >
      {/* No permanent line: the gap between cards is the handle. A small grip only
          fades in on hover, keyboard focus or while dragging. */}
      <span
        className={`absolute rounded-full bg-mute/50 opacity-0 transition-[opacity,background-color] duration-150 group-hover:opacity-100 group-focus-visible:bg-link group-focus-visible:opacity-100 group-active:bg-link group-active:opacity-100 ${
          isCol ? "left-1/2 top-1/2 h-10 w-1 -translate-x-1/2 -translate-y-1/2" : "left-1/2 top-1/2 h-1 w-10 -translate-x-1/2 -translate-y-1/2"
        }`}
      />
    </div>
  );
}
