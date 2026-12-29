import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "outline";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-accent-fill text-white hover:bg-accent border border-white/[0.12] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(0,0,0,0.25)]",
  secondary:
    "bg-white/[0.09] text-on-surface border border-white/[0.10] hover:bg-white/[0.14] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
  outline:
    "bg-transparent text-on-surface-variant border border-white/[0.12] hover:bg-white/[0.07] hover:text-on-surface font-medium",
  ghost:
    "bg-transparent text-on-surface-variant border border-transparent hover:bg-white/[0.08] hover:text-on-surface font-medium",
  danger:
    "bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25 font-medium",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-[10px]",
  md: "h-9 px-4 text-sm gap-2 rounded-[10px]",
  lg: "h-10 px-5 text-sm gap-2 rounded-xl",
  icon: "h-9 w-9 p-0 rounded-full",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = "primary", size = "md", type = "button", ...props },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap font-label transition-all duration-150 ease-out active:scale-[0.98]",
          "disabled:pointer-events-none disabled:opacity-45 cursor-pointer",
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
