type Props = {
  size?: number;
  className?: string;
  bin?: string;
  stencil?: string;
  sparkle?: string;
  title?: string;
};

export function BinLogo({
  size = 64,
  className,
  bin = "#f4ecd8",
  stencil = "#1c4232",
  sparkle = "#a8e94a",
  title = "Washing Wheelies bin logo",
}: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      role="img"
      aria-label={title}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>{title}</title>
      <g transform="rotate(6 48 50)">
        {/* lid */}
        <rect x="20" y="18" width="56" height="9" rx="3" fill={bin} />
        <rect x="40" y="14" width="16" height="6" rx="2" fill={bin} />
        {/* body */}
        <path
          d="M24 28 H72 L68 78 Q67.5 82 63.5 82 H32.5 Q28.5 82 28 78 Z"
          fill={bin}
        />
        {/* hex stencil cut */}
        <g fill={stencil}>
          <polygon points="48,37 60,44 60,58 48,65 36,58 36,44" />
        </g>
        {/* WW stencilled out of the hex (cream cuts in green) */}
        <g fill={bin} fontFamily="ui-sans-serif, system-ui" fontWeight="900" fontSize="14" textAnchor="middle">
          <text x="48" y="56" letterSpacing="-1">WW</text>
        </g>
        {/* wheel */}
        <circle cx="48" cy="86" r="5" fill={stencil} />
      </g>
      {/* sparkles, upright (outside rotated group) */}
      <g fill={sparkle}>
        <path d="M78 14 L80 19 L85 21 L80 23 L78 28 L76 23 L71 21 L76 19 Z" />
        <path d="M88 26 L89 29 L92 30 L89 31 L88 34 L87 31 L84 30 L87 29 Z" />
        <path d="M70 28 L71 30 L73 31 L71 32 L70 34 L69 32 L67 31 L69 30 Z" />
      </g>
    </svg>
  );
}
