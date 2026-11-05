import { memo, useLayoutEffect, useRef } from "react";
import { renderSymbol } from "../lib/render";
import { keepFitted } from "../lib/fit";

/** Rendered math, scaled down to always fit its box (no overflow, no wrapping onto a 2nd line). */
export default memo(function Glyph({ latex, fallback, className = "text-[15px]" }: { latex: string; fallback: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => keepFitted(ref.current!), [latex]);
  return (
    <span
      ref={ref}
      className={`math-fit pointer-events-none inline-block origin-center whitespace-nowrap leading-none ${className}`}
      dangerouslySetInnerHTML={{ __html: renderSymbol(latex) || fallback }}
    />
  );
});
