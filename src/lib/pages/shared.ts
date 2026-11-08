import type { Block } from "./types";

/** Language-independent demo blocks reused by every translation. */
export const EULER: Block = { math: "e^{i\\pi} + 1 = 0 \\qquad \\int_{0}^{\\infty} e^{-x^{2}}\\,dx = \\frac{\\sqrt{\\pi}}{2}" };
export const ALIGNED_CODE: Block = { pre: "\\begin{aligned}\n  (a+b)^2 &= a^2 + 2ab + b^2 \\\\\n          &= 25 + 2ab\n\\end{aligned}" };
export const ALIGNED_MATH: Block = { math: "\\begin{aligned}(a+b)^2 &= a^2 + 2ab + b^2 \\\\ &= 25 + 2ab\\end{aligned}" };
export const CHEM: Block = { math: "2\\mathrm{H_2} + \\mathrm{O_2} \\rightarrow 2\\mathrm{H_2O}" };
