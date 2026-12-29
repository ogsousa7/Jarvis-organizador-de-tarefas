import { forwardRef, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          "w-full rounded-[10px] bg-white/[0.06] border border-white/[0.10] px-3 py-2 text-sm text-on-surface",
          "[&>option]:bg-surface-container-low [&>option]:text-on-surface [&>optgroup]:bg-surface-container-low [&>optgroup]:text-on-surface-variant",
          "transition-all duration-150 ease-out cursor-pointer",
          "focus:border-accent focus:bg-white/[0.08] focus:outline-none focus:ring-2 focus:ring-accent/30",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      >
        {children}
      </select>
    );
  },
);

Select.displayName = "Select";
