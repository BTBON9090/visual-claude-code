// 通用 UI 基础组件库
import { cn } from '@/lib/utils';
import { HTMLAttributes, ButtonHTMLAttributes, forwardRef } from 'react';

// ── Button ─────────────────────────────────────────────────
type ButtonVariant = 'primary' | 'ghost' | 'danger' | 'outline';
type ButtonSize    = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'ghost', size = 'md', children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 font-medium transition-all duration-150 cursor-pointer select-none whitespace-nowrap',
          'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-brand)] disabled:opacity-40 disabled:cursor-not-allowed',
          {
            'bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-light)] active:bg-[var(--color-brand-dark)] rounded-[var(--radius-md)]': variant === 'primary',
            'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-white/5 rounded-[var(--radius-md)]': variant === 'ghost',
            'border border-[var(--color-border-light)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] rounded-[var(--radius-md)]': variant === 'outline',
            'text-[var(--color-error)] hover:bg-[var(--color-error)]/10 rounded-[var(--radius-md)]': variant === 'danger',
          },
          {
            'h-7 px-2.5 text-xs': size === 'sm',
            'h-9 px-4 text-sm': size === 'md',
            'h-11 px-6 text-base': size === 'lg',
          },
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

// ── Badge ──────────────────────────────────────────────────
type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info';
interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
        {
          'bg-white/8 text-[var(--color-text-secondary)]':  variant === 'default',
          'bg-[var(--color-success)]/15 text-[var(--color-success)]': variant === 'success',
          'bg-[var(--color-warning)]/15 text-[var(--color-warning)]': variant === 'warning',
          'bg-[var(--color-error)]/15 text-[var(--color-error)]':     variant === 'error',
          'bg-[var(--color-info)]/15 text-[var(--color-info)]':       variant === 'info',
        },
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

// ── Divider ────────────────────────────────────────────────
export function Divider({ className }: { className?: string }) {
  return <div className={cn('h-px bg-[var(--color-border)]', className)} />;
}

// ── Spinner ────────────────────────────────────────────────
export function Spinner({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={cn('animate-spin', className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeOpacity="0.2" />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

// ── IconButton ─────────────────────────────────────────────
interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  active?: boolean;
}

export function IconButton({ className, label, active, children, ...props }: IconButtonProps) {
  return (
    <button
      title={label}
      aria-label={label}
      className={cn(
        'inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-md)] transition-all duration-150 cursor-pointer',
        'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-white/5',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-brand)]',
        active && 'text-[var(--color-brand)] bg-[var(--color-brand)]/10',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

// ── Tooltip wrapper (简版) ────────────────────────────────
export function Tooltip({ content, children }: { content: string; children: React.ReactNode }) {
  return (
    <div className="relative group">
      {children}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 px-2 py-1 rounded-[var(--radius-sm)] text-xs bg-[#1E1E1E] text-[var(--color-text-primary)] whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity shadow-[var(--shadow-menu)] z-50">
        {content}
      </div>
    </div>
  );
}

// ── Empty State ────────────────────────────────────────────
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 px-6 text-center">
      {icon && <div className="text-[var(--color-text-disabled)] opacity-50">{icon}</div>}
      <div>
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">{title}</p>
        {description && (
          <p className="text-xs text-[var(--color-text-disabled)] mt-1">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

// ── Input ──────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label className="text-xs font-medium text-[var(--color-text-secondary)]">{label}</label>
        )}
        <input
          ref={ref}
          className={cn(
            'h-9 w-full px-3 rounded-[var(--radius-md)] text-sm selectable',
            'bg-white/5 border border-[var(--color-border-light)]',
            'text-[var(--color-text-primary)] placeholder:text-[var(--color-text-disabled)]',
            'focus:outline-none focus:border-[var(--color-brand)] focus:bg-white/8',
            'transition-all duration-150',
            error && 'border-[var(--color-error)]',
            className
          )}
          {...props}
        />
        {hint && !error && (
          <p className="text-xs text-[var(--color-text-disabled)]">{hint}</p>
        )}
        {error && (
          <p className="text-xs text-[var(--color-error)]">{error}</p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
