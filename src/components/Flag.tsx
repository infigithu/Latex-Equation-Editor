/** Small inline SVG flags (emoji flags don't render on Windows). 3:2 ratio, rounded by the caller. */
export default function Flag({ code, className = "" }: { code: "us" | "cn" | "fr" | "de" | "jp"; className?: string }) {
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
  }
}
