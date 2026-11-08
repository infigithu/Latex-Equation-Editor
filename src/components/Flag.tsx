export type FlagCode = "us" | "cn" | "fr" | "de" | "jp" | "kr" | "es" | "br" | "it" | "nl" | "se" | "no" | "dk" | "sa";

/** Small inline SVG flags (emoji flags don't render on Windows). 3:2 ratio, rounded by the caller. */
export default function Flag({ code, className = "" }: { code: FlagCode; className?: string }) {
  const common = { viewBox: "0 0 30 20", className: `block shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10 ${className}`, "aria-hidden": true } as const;
  switch (code) {
    case "us":
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#fff" />
          {[0, 2, 4, 6, 8, 10, 12].map((i) => <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#b22234" />)}
          <rect width="13" height={(20 / 13) * 7} fill="#3c3b6e" />
          {[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => <circle key={`${r}${c}`} cx={1.6 + c * 2.45} cy={1.5 + r * 2.5} r=".55" fill="#fff" />))}
        </svg>
      );
    case "cn":
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#de2910" />
          <polygon fill="#ffde00" points="5,2 5.9,4.8 8.8,4.8 6.4,6.5 7.3,9.3 5,7.6 2.7,9.3 3.6,6.5 1.2,4.8 4.1,4.8" />
          {[[10, 2], [12, 4], [12, 7], [10, 9]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r=".8" fill="#ffde00" />)}
        </svg>
      );
    case "fr":
      return (
        <svg {...common}>
          <rect width="10" height="20" fill="#002395" />
          <rect x="10" width="10" height="20" fill="#fff" />
          <rect x="20" width="10" height="20" fill="#ed2939" />
        </svg>
      );
    case "de":
      return (
        <svg {...common}>
          <rect width="30" height="7" fill="#000" />
          <rect y="6.67" width="30" height="6.67" fill="#dd0000" />
          <rect y="13.33" width="30" height="6.67" fill="#ffce00" />
        </svg>
      );
    case "jp":
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#fff" />
          <circle cx="15" cy="10" r="6" fill="#bc002d" />
        </svg>
      );
    case "kr":
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#fff" />
          <path d="M9.5 10a5.5 5.5 0 0 1 11 0z" fill="#cd2e3a" transform="rotate(-33.7 15 10)" />
          <path d="M20.5 10a5.5 5.5 0 0 1-11 0z" fill="#0047a0" transform="rotate(-33.7 15 10)" />
          {[[4, 3.5, 33], [26, 3.5, -33], [4, 16.5, -33], [26, 16.5, 33]].map(([x, y, r]) => (
            <g key={`${x}${y}`} transform={`rotate(${r} ${x} ${y})`} fill="#000"><rect x={x - 2.4} y={y - 1.6} width="4.8" height=".8" /><rect x={x - 2.4} y={y - .4} width="4.8" height=".8" /><rect x={x - 2.4} y={y + .8} width="4.8" height=".8" /></g>
          ))}
        </svg>
      );
    case "es":
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#aa151b" />
          <rect y="5" width="30" height="10" fill="#f1bf00" />
        </svg>
      );
    case "br":
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#009c3b" />
          <polygon points="15,2 27,10 15,18 3,10" fill="#ffdf00" />
          <circle cx="15" cy="10" r="4.4" fill="#002776" />
          <path d="M10.8 9.2q4.2-1.1 8.4 1.4" stroke="#fff" strokeWidth=".8" fill="none" />
        </svg>
      );
    case "it":
      return (
        <svg {...common}>
          <rect width="10" height="20" fill="#009246" />
          <rect x="10" width="10" height="20" fill="#fff" />
          <rect x="20" width="10" height="20" fill="#ce2b37" />
        </svg>
      );
    case "nl":
      return (
        <svg {...common}>
          <rect width="30" height="7" fill="#ae1c28" />
          <rect y="6.67" width="30" height="6.67" fill="#fff" />
          <rect y="13.33" width="30" height="6.67" fill="#21468b" />
        </svg>
      );
    case "se":
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#006aa7" />
          <rect x="9" width="4" height="20" fill="#fecc00" />
          <rect y="8" width="30" height="4" fill="#fecc00" />
        </svg>
      );
    case "no":
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#ba0c2f" />
          <rect x="8" width="6" height="20" fill="#fff" />
          <rect y="7" width="30" height="6" fill="#fff" />
          <rect x="9.5" width="3" height="20" fill="#00205b" />
          <rect y="8.5" width="30" height="3" fill="#00205b" />
        </svg>
      );
    case "dk":
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#c8102e" />
          <rect x="9" width="3.5" height="20" fill="#fff" />
          <rect y="8.25" width="30" height="3.5" fill="#fff" />
        </svg>
      );
    case "sa":
      return (
        <svg {...common}>
          <rect width="30" height="20" fill="#006c35" />
          <rect x="7" y="6" width="16" height="1.8" rx=".9" fill="#fff" />
          <rect x="9" y="9.2" width="12" height="1.2" rx=".6" fill="#fff" />
          <rect x="7" y="14" width="16" height="1" fill="#fff" />
          <polygon points="21,13.6 24,14.5 21,15.4" fill="#fff" />
        </svg>
      );
  }
}
