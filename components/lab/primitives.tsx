"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export function cn(
  ...values: Array<string | false | null | undefined>
): string {
  return values.filter(Boolean).join(" ");
}

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & {
  label: string;
  active?: boolean;
};

export function IconButton({
  label,
  active,
  className,
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={typeof active === "boolean" ? active : undefined}
      className={cn(
        "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-ink-soft text-paper-dim transition-colors hover:border-line-strong hover:text-paper disabled:cursor-not-allowed disabled:opacity-35",
        active &&
          "border-accent/60 bg-accent/10 text-accent-strong hover:border-accent hover:text-accent-strong",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({
  variant = "secondary",
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        variant === "primary" &&
          "bg-paper text-ink hover:bg-white focus-visible:outline-ink",
        variant === "secondary" &&
          "border border-line bg-ink-soft text-paper hover:border-line-strong",
        variant === "ghost" && "text-paper-dim hover:text-paper",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-line bg-ink px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-paper-dim",
        className,
      )}
    >
      {children}
    </span>
  );
}
