import { useRef } from "react";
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
  const start = useRef<{ p: number; s: number } | null>(null);
  const clamp = (n: number) => Math.round(Math.min(max, Math.max(min, n)));
  const isCol = axis === "col";
  const end = () => { start.current = null; document.body.style.userSelect = ""; };

  return (
    <div
      role="separator"
      aria-orientation={isCol ? "vertical" : "horizontal"}
      aria-label={label}
      aria-valuenow={size}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      title={t("split.title")}
      className={`group relative hidden shrink-0 touch-none select-none outline-none lg:block ${isCol ? "w-3 cursor-col-resize" : "h-3 cursor-row-resize"}`}
      onPointerDown={(e) => {
        // Primary button only: a right-click (context menu) never gets a pointerup here,
        // which used to leave the drag "armed" so plain hovering kept resizing.
        if (e.button !== 0) return;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        start.current = { p: isCol ? e.clientX : e.clientY, s: size };
        document.body.style.userSelect = "none";
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        // Button no longer held (release was missed): end the drag instead of resizing.
        if (e.pointerType === "mouse" && (e.buttons & 1) === 0) return end();
        const d = ((isCol ? e.clientX : e.clientY) - start.current.p) * dir;
        const next = clamp(start.current.s + d);
        if (next !== size) onResize(next);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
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
