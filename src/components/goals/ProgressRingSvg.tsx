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
  primary: "var(--jarvis-primary-container)",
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
  const radius = isLarge ? 35 : 25;
  const outerRadius = isLarge ? 41 : 30;
  const strokeWidth = isLarge ? 6 : 5;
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
      {/* Track */}
      <circle
        cx={center}
        cy={center}
        r={radius}
        stroke="var(--jarvis-surface-container-high)"
        strokeWidth={strokeWidth}
      />
      {/* Outer dashed telemetry calibration ring */}
      <circle
        cx={center}
        cy={center}
        r={outerRadius}
        stroke="var(--jarvis-outline-variant)"
        strokeWidth="1"
        strokeDasharray={isLarge ? "2 4" : "2 3"}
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
            y={sublabel ? center - 2 : center + 6}
            textAnchor="middle"
            fill="var(--jarvis-on-surface)"
            fontFamily="var(--font-space-grotesk), sans-serif"
            fontSize="18"
            fontWeight="700"
          >
            {clamped}%
          </text>
          {sublabel ? (
            <text
              x={center}
              y={center + 13}
              textAnchor="middle"
              fill="var(--jarvis-primary)"
              fontFamily="var(--font-geist-mono), monospace"
              fontSize="10"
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
          fontFamily="var(--font-geist-mono), monospace"
          fontSize="12"
          fontWeight="500"
        >
          {clamped}%
        </text>
      )}
    </svg>
  );
}
