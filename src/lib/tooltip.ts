/**
 * Global custom tooltip controller.
 * Replicates the exact styling, positioning, arrow, and animation
 * used for the alignment icons across all icons, symbols, and buttons.
 */

let tooltipEl: HTMLElement | null = null;
let currentTarget: HTMLElement | null = null;

function ensureTooltipEl(): HTMLElement {
  if (!tooltipEl && typeof document !== "undefined") {
    tooltipEl = document.createElement("div");
    tooltipEl.setAttribute("role", "tooltip");
    tooltipEl.className =
      "pointer-events-none fixed z-[9999] whitespace-nowrap rounded-md border border-hairline bg-elevated px-2 py-1 text-[12px] font-medium text-ink shadow-md backdrop-blur-sm";
    tooltipEl.style.display = "none";
    document.body.appendChild(tooltipEl);
  }
  return tooltipEl!;
}

export function hideTooltip() {
  if (tooltipEl) {
    tooltipEl.style.display = "none";
    tooltipEl.innerHTML = "";
  }
  currentTarget = null;
}

export function showTooltip(target: HTMLElement, text: string) {
  if (!text || typeof document === "undefined") return;
  const el = ensureTooltipEl();
  currentTarget = target;

  const rect = target.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const isBelow = rect.top < 36;
  const x = Math.max(16, Math.min(window.innerWidth - 16, rect.left + rect.width / 2));
  const y = isBelow ? rect.bottom + 6 : rect.top - 6;

  el.innerHTML = `
    <span>${text}</span>
    ${
      isBelow
        ? `<span class="absolute left-1/2 bottom-full -translate-x-1/2 border-4 border-transparent border-b-hairline" aria-hidden="true"></span>
           <span class="absolute left-1/2 bottom-full -translate-x-1/2 -mb-0.5 border-[3.5px] border-transparent border-b-elevated" aria-hidden="true"></span>`
        : `<span class="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-hairline" aria-hidden="true"></span>
           <span class="absolute left-1/2 top-full -translate-x-1/2 -mt-0.5 border-[3.5px] border-transparent border-t-elevated" aria-hidden="true"></span>`
    }
  `;

  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.transform = isBelow ? "translate(-50%, 0)" : "translate(-50%, -100%)";
  el.style.display = "block";
  el.style.animation = "lee-dlg-fade .12s ease-out";
}

let initialized = false;

export function initGlobalTooltips() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  function findTooltipTarget(node: EventTarget | null): { el: HTMLElement; text: string } | null {
    if (!(node instanceof Element)) return null;
    const target = node.closest<HTMLElement>("[data-tooltip], [data-tip], [title]");
    if (!target) return null;

    let text = target.getAttribute("data-tooltip") || target.getAttribute("data-tip");
    if (!text && target.hasAttribute("title")) {
      const raw = target.getAttribute("title");
      if (raw) {
        text = raw;
        target.setAttribute("data-tooltip", raw);
        target.removeAttribute("title");
      }
    }

    if (!text || !text.trim()) return null;
    return { el: target, text: text.trim() };
  }

  document.addEventListener(
    "pointerover",
    (e) => {
      const found = findTooltipTarget(e.target);
      if (found) {
        showTooltip(found.el, found.text);
      }
    },
    { passive: true }
  );

  document.addEventListener(
    "pointerout",
    (e) => {
      if (currentTarget && !currentTarget.contains(e.relatedTarget as Node | null)) {
        hideTooltip();
      }
    },
    { passive: true }
  );

  document.addEventListener(
    "focusin",
    (e) => {
      const found = findTooltipTarget(e.target);
      if (found) {
        showTooltip(found.el, found.text);
      }
    },
    { passive: true }
  );

  document.addEventListener("focusout", hideTooltip, { passive: true });
  document.addEventListener("pointerdown", hideTooltip, { passive: true });
  window.addEventListener("scroll", hideTooltip, { passive: true, capture: true });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hideTooltip();
  });
}

