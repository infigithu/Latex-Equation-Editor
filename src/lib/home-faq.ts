// Single source for the visible home-page FAQ and its FAQPage JSON-LD.
export const faqs = [
  {
    q: "How do I write math formulas in LaTeX?",
    a: "Type LaTeX code in the code panel, or edit the rendered equation directly in the math field, and the preview updates live. Use ^ for powers, _ for subscripts, \\frac{a}{b} for fractions and \\sqrt{x} for roots. Click the symbol palette to insert commands you do not remember, then copy the finished LaTeX.",
  },
  {
    q: "What is a LaTeX equation?",
    a: "A LaTeX equation is a mathematical formula written as plain text commands, such as \\frac{a}{b} or \\int_0^1 x\\,dx, which LaTeX typesets into properly formatted math. It is the standard way to write formulas in papers, theses and textbooks. This editor shows the typeset result as you type so you can check it instantly.",
  },
  {
    q: "How to convert an equation to LaTeX?",
    a: "Build the equation visually: click symbols in the palette or type in the math field, and the matching LaTeX code appears in the code panel beside it. Both views stay in sync, so you can also refine the code by hand. When it looks right, copy the LaTeX and paste it into your document.",
  },
  {
    q: "How do I convert a Word equation to LaTeX?",
    a: "Rebuild the formula in the editor by typing it in the math field or choosing symbols from the palette, then copy the LaTeX code it generates. The copy menu can also give you MathML, which Word understands, so you can paste an equation back into Word. This editor does not import Word files directly.",
  },
  {
    q: "Is the LaTeX editor free?",
    a: "Yes. This online LaTeX equation editor is completely free, needs no account or login, and there is nothing to install. Rendering, saving to the equation library and exporting all happen in your browser, so your equations stay on your device.",
  },
  {
    q: "How to adjust alignment in LaTeX?",
    a: "In LaTeX, the aligned environment lines up rows at each ampersand, usually before the equals sign. In this editor, turn on the alignment switch above the preview and choose left, center, right or align at the relation sign. You can also pick normal, relaxed or loose line spacing, and the code updates automatically.",
  },
  {
    q: "How to write an equation system in LaTeX?",
    a: "Use the cases environment to put a brace beside the equations, ending each row with a double backslash, for example \\begin{cases} x + y = 3 \\\\ x - y = 1 \\end{cases}. The symbol palette has a Cases template that inserts this structure for you, and the preview shows the system as you fill it in.",
  },
  {
    q: "How to use LaTeX for maths?",
    a: "Write your formula in math mode and use commands for each part: \\frac for fractions, \\sum and \\int for sums and integrals, and backslash names such as \\alpha for Greek letters. Typing a backslash in the code panel suggests commands, and the LaTeX symbols page lists every symbol you can click to copy.",
  },
  {
    q: "How to format an equation in LaTeX?",
    a: "Use environments and spacing commands. Wrap multi-line work in aligned, add \\, or \\quad for spacing, and \\mathrm to keep text upright. In this editor you can set line alignment and spacing from the controls above the preview, see the result live, and copy the finished LaTeX, MathML, HTML, PNG or SVG.",
  },
  {
    q: "How do I insert an equation in LaTeX?",
    a: "Write the equation here, copy the LaTeX code, and paste it into your document between dollar signs for inline math, or inside \\[ and \\] or an equation environment for a displayed formula. If you need an image instead, the copy menu exports the equation as PNG or SVG.",
  },
  {
    q: "How to do center alignment in LaTeX?",
    a: "Display equations are centered by default. For several lines, use the gathered environment to center every row, or aligned when you want them lined up at the equals sign. In this editor, switch alignment on above the preview and select Center, and the editor writes the matching LaTeX for you.",
  },
];
