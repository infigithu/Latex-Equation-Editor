import type { Sym } from "./symbols";

/**
 * Further symbols from the standard LaTeX symbol lists (OEIS / "The Comprehensive
 * LaTeX Symbol List" basics) that the catalogue was missing. Keyed by the group they
 * belong to; merged in symbols.ts. All render in KaTeX.
 */
const r = String.raw;
const L = (pairs: [string, string][]): Sym[] => pairs.map(([latex, name]) => ({ latex, name }));
const T = (pairs: [string, string][]): Sym[] => pairs.map(([latex, name]) => ({ latex, name, insert: latex }));

export const MORE_SYMBOLS: Record<string, Sym[]> = {
  structures: T([
    [r`a + b`, "plus addition"], [r`a - b`, "minus subtraction"], [r`a = b`, "equals"],
    [r`a / b`, "slash division"], [r`a^{-1}`, "reciprocal inverse"], [r`\sqrt[3]{x}`, "cube root"],
    [r`x^2`, "square squared"], [r`x^3`, "cube cubed"], [r`e^{x}`, "exponential"], [r`n!`, "factorial"],
    [r`\%`, "percent"], [r`\frac{a}{b} \cdot \frac{c}{d}`, "multiply fractions"],
  ]),
  functions: ["arg", "deg", "hom", "inf", "sup", "lg", "coth", "Pr", "liminf", "limsup"].map((n) => ({ latex: `\\${n}`, name: n })),
  sets: L([
    [r`\gimel`, "gimel"], [r`\daleth`, "daleth"], [r`\Subset`, "double subset"], [r`\Supset`, "double superset"],
    [r`\sqsubset`, "square subset"], [r`\sqsupset`, "square superset"], [r`\sqsubseteq`, "square subset equal"],
    [r`\sqsupseteq`, "square superset equal"], [r`\nsupseteq`, "not superset"], [r`\subseteqq`, "subset double equal"],
    [r`\supseteqq`, "superset double equal"], [r`\varsubsetneq`, "proper subset variant"],
  ]),
  comparison: L([
    [r`\nless`, "not less"], [r`\ngtr`, "not greater"], [r`\leqq`, "less double equal"], [r`\geqq`, "greater double equal"],
    [r`\lessdot`, "less dot"], [r`\gtrdot`, "greater dot"], [r`\varpropto`, "proportional variant"], [r`\between`, "between"],
    [r`\pitchfork`, "pitchfork transverse"], [r`\multimap`, "multimap lollipop"], [r`\eqcirc`, "ring equal"],
    [r`\circeq`, "circle equal"], [r`\risingdotseq`, "rising dots equal"], [r`\fallingdotseq`, "falling dots equal"],
    [r`\vDash`, "double turnstile true"], [r`\Vvdash`, "triple turnstile"], [r`\nparallel`, "not parallel"],
  ]),
  arrows2: L([
    [r`\rightrightarrows`, "paired right arrows"], [r`\leftleftarrows`, "paired left arrows"],
    [r`\rightleftarrows`, "right over left arrows"], [r`\leftrightarrows`, "left over right arrows"],
    [r`\Lleftarrow`, "triple left arrow"], [r`\Rrightarrow`, "triple right arrow"], [r`\Lsh`, "left shift up arrow"],
    [r`\Rsh`, "right shift up arrow"], [r`\curvearrowleft`, "curved arrow left"], [r`\leftarrowtail`, "left arrow tail"],
    [r`\twoheadleftarrow`, "two head left"], [r`\upharpoonright`, "harpoon up right restriction"],
    [r`\downharpoonleft`, "harpoon down left"], [r`\upuparrows`, "paired up arrows"], [r`\downdownarrows`, "paired down arrows"],
    [r`\nleftarrow`, "not left arrow"], [r`\nLeftarrow`, "not double left"], [r`\nleftrightarrow`, "not left right"],
  ]),
  misc: L([
    [r`\surd`, "surd radical sign"], [r`\backprime`, "back prime"], [r`\diagup`, "diagonal up"], [r`\diagdown`, "diagonal down"],
    [r`\circledS`, "circled s"], [r`\blacktriangle`, "black triangle up"], [r`\blacktriangledown`, "black triangle down"],
    [r`\triangledown`, "triangle down"], [r`\blacklozenge`, "black lozenge"], [r`\star`, "star"], [r`\dag`, "dagger"],
    [r`\ddag`, "double dagger"], [r`\dots`, "dots ellipsis"], [r`\hslash`, "h slash"], [r`\Bbbk`, "blackboard k"],
    [r`\varkappa`, "kappa variant"],
  ]),
  physics: T([
    [r`\hbar`, "reduced planck constant"], [r`k_B`, "boltzmann constant"], [r`N_A`, "avogadro constant"],
    [r`\varepsilon_0`, "vacuum permittivity"], [r`\mu_0`, "vacuum permeability"], [r`c`, "speed of light"],
    [r`\vec{p} = m\vec{v}`, "momentum"], [r`E_k = \frac{1}{2}mv^2`, "kinetic energy"], [r`W = \vec{F}\cdot\vec{d}`, "work"],
    [r`P = \frac{dW}{dt}`, "power"], [r`V = IR`, "ohm law"], [r`\omega = 2\pi f`, "angular frequency"],
    [r`\nabla^2 \psi`, "laplacian wavefunction"], [r`\hat{p} = -i\hbar\nabla`, "momentum operator"],
    [r`\langle \hat{A} \rangle`, "expectation value operator"], [r`\sigma_x`, "pauli matrix"],
    [r`\partial_\mu`, "four gradient"], [r`F^{\mu\nu}`, "field tensor"], [r`\tau = \vec{r} \times \vec{F}`, "torque"],
  ]),
  units: T([
    [r`\mathrm{Hz}`, "hertz"], [r`\mathrm{Pa}`, "pascal"], [r`\mathrm{W}`, "watt"], [r`\mathrm{V}`, "volt"],
    [r`\Omega`, "ohm"], [r`\mathrm{eV}`, "electron volt"], [r`\text{\AA}`, "angstrom"], [r`\mathrm{km/h}`, "kilometres per hour"],
    [r`\mathrm{kg\,m^{-3}}`, "density unit"], [r`\mathrm{mol\,L^{-1}}`, "molarity unit"], [r`\mathrm{^\circ F}`, "fahrenheit"],
  ]),
  chemistry: T([
    [r`\mathrm{(s)}`, "solid state symbol"], [r`\mathrm{(l)}`, "liquid state symbol"], [r`\mathrm{(g)}`, "gas state symbol"],
    [r`\mathrm{(aq)}`, "aqueous state symbol"], [r`\mathrm{Na^+_{(aq)}}`, "aqueous sodium ion"],
    [r`[\mathrm{H^+}]`, "concentration"], [r`K_{sp}`, "solubility product"], [r`\mathrm{p}K_a`, "pka acid constant"],
    [r`\Delta G^\circ`, "standard gibbs energy"], [r`\Delta S^\circ`, "standard entropy change"],
    [r`\mathrm{A} \rightleftharpoons \mathrm{B}`, "equilibrium arrow"], [r`\mathrm{A} \longleftarrow \mathrm{B}`, "reverse reaction"],
    [r`\mathrm{CH_4}`, "methane"], [r`\mathrm{C_2H_5OH}`, "ethanol"], [r`\mathrm{HCl}`, "hydrochloric acid"],
    [r`\mathrm{NaOH}`, "sodium hydroxide"], [r`\mathrm{KMnO_4}`, "potassium permanganate"], [r`\mathrm{MnO_4^-}`, "permanganate ion"],
    [r`\mathrm{NO_3^-}`, "nitrate ion"], [r`\mathrm{PO_4^{3-}}`, "phosphate ion"], [r`\mathrm{NH_4^+}`, "ammonium ion"],
    [r`\overset{\delta+}{\mathrm{H}}-\overset{\delta-}{\mathrm{Cl}}`, "partial charge dipole"],
    [r`\mathrm{C=O}`, "double bond"], [r`\mathrm{C\equiv C}`, "triple bond"],
  ]),
};
