import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'dark' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-button font-semibold leading-none transition-colors disabled:opacity-50 disabled:pointer-events-none';

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-xs',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-sm',
};

const variants: Record<ButtonVariant, string> = {
  // Rose Gold fill with Sapphire text: ~7:1 contrast (white text would fail).
  primary: 'bg-rose text-sapphire hover:bg-rose-deep',
  secondary: 'border border-hairline bg-surface text-slate hover:bg-canvas',
  ghost: 'text-slate hover:bg-rose-wash',
  dark: 'bg-sapphire text-white hover:bg-slate',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};

export function buttonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
): string {
  return cn(base, sizes[size], variants[variant], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}

export interface ButtonLinkProps {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  'aria-label'?: string;
}

export function ButtonLink({
  href,
  children,
  variant = 'primary',
  size = 'md',
  className,
  'aria-label': ariaLabel,
}: ButtonLinkProps) {
  return (
    <Link href={href} className={buttonClasses(variant, size, className)} aria-label={ariaLabel}>
      {children}
    </Link>
  );
}
