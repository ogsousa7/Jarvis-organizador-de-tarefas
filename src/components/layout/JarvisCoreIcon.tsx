import { cn } from "@/lib/utils";

export interface JarvisCoreIconProps {
  size?: number;
  active?: boolean;
  className?: string;
}

export function JarvisCoreIcon({
  size = 36,
  active = false,
  className,
}: JarvisCoreIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <circle
        cx="18"
        cy="18"
        r="16"
        stroke="var(--jarvis-primary-container)"
        strokeOpacity={active ? "0.75" : "0.35"}
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />
      <circle
        cx="18"
        cy="18"
        r="11"
        stroke="var(--jarvis-primary)"
        strokeWidth="1.5"
      />
      <circle
        cx="18"
        cy="18"
        r="5"
        fill="var(--jarvis-primary-container)"
      />
      <path
        d="M18 2V6M18 30V34M2 18H6M30 18H34"
        stroke="var(--jarvis-primary-container)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
