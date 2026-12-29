"use client";

export interface ProgressRingSvgProps {
  percentage: number;
  sublabel?: string;
  size?: "md" | "lg";
  tone?: "primary" | "success" | "warning";
}

const strokeColorByTone: Record<
  NonNullable<ProgressRingSvgProps["tone"]>,
  string
> = {
  primary: "var(--apple-accent)",
  success: "var(--jarvis-success)",
  warning: "var(--jarvis-warning)",
};

export function ProgressRingSvg({
  percentage,
  sublabel,
  size = "md",
  tone = "primary",
}: ProgressRingSvgProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const isLarge = size === "lg";
  const boxSize = isLarge ? 88 : 64;
  const center = boxSize / 2;
  const radius = isLarge ? 36 : 26;
  const strokeWidth = isLarge ? 7 : 5.5;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  const strokeColor = strokeColorByTone[tone];

  return (
    <svg
      width={boxSize}
      height={boxSize}
      viewBox={`0 0 ${boxSize} ${boxSize}`}
      fill="none"
      role="img"
      aria-label={`Progresso de ${clamped}%`}
      className="shrink-0"
    >
      {/* Clean Apple Activity Ring Track */}
      <circle
        cx={center}
        cy={center}
        r={radius}
        stroke="rgba(255, 255, 255, 0.10)"
        strokeWidth={strokeWidth}
      />
      {/* Active progress arc */}
      <circle
        cx={center}
        cy={center}
        r={radius}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        transform={`rotate(-90 ${center} ${center})`}
        className="transition-[stroke-dashoffset] duration-300 ease-out"
      />

      {isLarge ? (
        <>
          <text
            x={center}
            y={sublabel ? center - 1 : center + 6}
            textAnchor="middle"
            fill="var(--jarvis-on-surface)"
            fontFamily="var(--font-headline)"
            fontSize="18"
            fontWeight="700"
            className="tabular-nums"
          >
            {clamped}%
          </text>
          {sublabel ? (
            <text
              x={center}
              y={center + 14}
              textAnchor="middle"
              fill="var(--jarvis-on-surface-variant)"
              fontFamily="var(--font-sans)"
              fontSize="10"
              fontWeight="500"
              className="tabular-nums"
            >
              {sublabel}
            </text>
          ) : null}
        </>
      ) : (
        <text
          x={center}
          y={center + 4}
          textAnchor="middle"
          fill="var(--jarvis-on-surface)"
          fontFamily="var(--font-sans)"
          fontSize="12"
          fontWeight="600"
          className="tabular-nums"
        >
          {clamped}%
        </text>
      )}
    </svg>
  );
}
