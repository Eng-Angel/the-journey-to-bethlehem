import React from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./icons";

export type ButtonVariant = "gold" | "dark" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  gold: "btn-gold",
  dark: "btn-dark",
  danger: "btn-danger",
  ghost: "btn-ghost",
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-sm rounded-lg gap-1.5",
  md: "px-6 py-2.5 text-base rounded-xl gap-2",
  lg: "px-8 py-3.5 text-lg rounded-xl gap-2.5",
};

const BASE_CLASS =
  "inline-flex items-center justify-center font-display font-bold leading-tight transition-all duration-200 disabled:opacity-45 disabled:cursor-not-allowed disabled:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold focus-visible:ring-offset-2 focus-visible:ring-offset-midnight-navy";

export function buttonClass(
  variant: ButtonVariant = "dark",
  size: ButtonSize = "md",
  className?: string
): string {
  return cn(BASE_CLASS, VARIANT_CLASS[variant], SIZE_CLASS[size], className);
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconPosition?: "start" | "end";
}

export function AppButton({
  variant = "dark",
  size = "md",
  icon,
  iconPosition = "start",
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const iconSize = size === "lg" ? "w-5 h-5" : size === "sm" ? "w-4 h-4" : "w-4.5 h-4.5";
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {icon && iconPosition === "start" ? (
        <Icon name={icon} className={cn(iconSize, "shrink-0")} />
      ) : null}
      {children != null ? <span>{children}</span> : null}
      {icon && iconPosition === "end" ? (
        <Icon name={icon} className={cn(iconSize, "shrink-0")} />
      ) : null}
    </button>
  );
}

export function PrimaryButton(props: Omit<ButtonProps, "variant">) {
  return <AppButton variant="gold" {...props} />;
}

export function SecondaryButton(props: Omit<ButtonProps, "variant">) {
  return <AppButton variant="dark" {...props} />;
}

export function DangerButton(props: Omit<ButtonProps, "variant">) {
  return <AppButton variant="danger" {...props} />;
}

interface ButtonLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconPosition?: "start" | "end";
}

export function ButtonLink({
  href,
  variant = "dark",
  size = "md",
  icon,
  iconPosition = "start",
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  const iconSize = size === "lg" ? "w-5 h-5" : size === "sm" ? "w-4 h-4" : "w-4.5 h-4.5";
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...rest}>
      {icon && iconPosition === "start" ? (
        <Icon name={icon} className={cn(iconSize, "shrink-0")} />
      ) : null}
      {children != null ? <span>{children}</span> : null}
      {icon && iconPosition === "end" ? (
        <Icon name={icon} className={cn(iconSize, "shrink-0")} />
      ) : null}
    </Link>
  );
}
