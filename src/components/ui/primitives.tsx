import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X, AlertTriangle, PackageOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AvailabilityStatus, BookingStatus, CleaningStatus, GarmentCondition } from '@/types';

/* ── Button ─────────────────────────────────────────────── */
export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A16B] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]',
  {
    variants: {
      variant: {
        default: 'bg-[#18243A] text-white hover:bg-[#223250] shadow-sm hover:shadow',
        gold: 'bg-[#C6A16B] text-[#101929] hover:bg-[#B89159] shadow-sm font-semibold',
        outline: 'border border-[#DDD4C4] bg-white text-[#18243A] hover:bg-[#F7F4EE] hover:border-[#C6A16B]',
        ghost: 'text-[#18243A] hover:bg-[#ECE6DA]/70',
        destructive: 'bg-rose-700 text-white hover:bg-rose-800 shadow-sm',
        subtle: 'bg-[#F0EBE1] text-[#18243A] hover:bg-[#E5DEC9]',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8.5 px-3 text-xs rounded-lg',
        lg: 'h-11 px-6 text-base',
        icon: 'h-9 w-9 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = 'Button';

/* ── Card ───────────────────────────────────────────────── */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[#E7E0D3] bg-white shadow-[0_2px_12px_-4px_rgba(24,36,58,0.06)] transition-shadow duration-200',
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5 pb-3 flex items-start justify-between gap-3', className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-base font-semibold text-[#18243A] tracking-tight', className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5 pt-0', className)} {...props} />;
}

/* ── Form Inputs ────────────────────────────────────────── */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-xl border border-[#DDD4C4] bg-white px-3.5 py-2 text-sm text-[#18243A] placeholder:text-[#8E8A80] transition-colors focus:border-[#C6A16B] focus:outline-none focus:ring-2 focus:ring-[#C6A16B]/20 disabled:cursor-not-allowed disabled:bg-[#F7F4EE] disabled:opacity-70',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[84px] w-full rounded-xl border border-[#DDD4C4] bg-white px-3.5 py-2.5 text-sm text-[#18243A] placeholder:text-[#8E8A80] transition-colors focus:border-[#C6A16B] focus:outline-none focus:ring-2 focus:ring-[#C6A16B]/20 disabled:cursor-not-allowed disabled:opacity-70',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-xl border border-[#DDD4C4] bg-white px-3 py-2 text-sm text-[#18243A] transition-colors focus:border-[#C6A16B] focus:outline-none focus:ring-2 focus:ring-[#C6A16B]/20 disabled:cursor-not-allowed disabled:opacity-70',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export function Label({
  className,
  required,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label
      className={cn('block text-xs font-semibold uppercase tracking-wider text-[#5A5A60] mb-1.5', className)}
      {...props}
    >
      {children}
      {required && <span className="text-rose-600 ml-0.5">*</span>}
    </label>
  );
}

/* ── Badge & Status Badges ──────────────────────────────── */
export function Badge({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide border whitespace-nowrap',
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function StatusBadge({
  status,
}: {
  status: AvailabilityStatus | BookingStatus | CleaningStatus;
}) {
  const styles: Record<string, string> = {
    // Garment availability
    Available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Booked: 'bg-sky-50 text-sky-800 border-sky-200',
    Rented: 'bg-[#18243A]/10 text-[#18243A] border-[#18243A]/20',
    'Under Cleaning': 'bg-amber-50 text-amber-800 border-amber-200',
    'Under Repair': 'bg-rose-50 text-rose-800 border-rose-200',
    'Quality Check': 'bg-purple-50 text-purple-800 border-purple-200',
    Archived: 'bg-stone-100 text-stone-600 border-stone-200',
    // Bookings
    Enquiry: 'bg-stone-100 text-stone-700 border-stone-200',
    Confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
    'Advance Paid': 'bg-[#C6A16B]/15 text-[#7A5B2B] border-[#C6A16B]/40',
    'Ready for Pickup': 'bg-indigo-50 text-indigo-800 border-indigo-200',
    Issued: 'bg-[#18243A] text-white border-[#18243A]',
    Returned: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Cancelled: 'bg-stone-100 text-stone-500 border-stone-200 line-through',
    Overdue: 'bg-rose-600 text-white border-rose-700',
    // Cleaning
    'Waiting for Cleaning': 'bg-amber-50 text-amber-800 border-amber-200',
    'Cleaning in Progress': 'bg-sky-50 text-sky-800 border-sky-200',
    'Cleaning Completed': 'bg-teal-50 text-teal-800 border-teal-200',
  };

  const dotStyles: Record<string, string> = {
    Available: 'bg-emerald-500',
    Booked: 'bg-sky-500',
    Rented: 'bg-[#18243A]',
    'Under Cleaning': 'bg-amber-500',
    'Under Repair': 'bg-rose-500',
    'Quality Check': 'bg-purple-500',
    Archived: 'bg-stone-400',
    Issued: 'bg-[#C6A16B]',
    Overdue: 'bg-white animate-pulse',
    Returned: 'bg-emerald-500',
    'Advance Paid': 'bg-[#C6A16B]',
    'Ready for Pickup': 'bg-indigo-500',
    Confirmed: 'bg-sky-500',
    'Waiting for Cleaning': 'bg-amber-500',
    'Cleaning in Progress': 'bg-sky-500',
    'Cleaning Completed': 'bg-teal-500',
  };

  return (
    <Badge className={styles[status] || 'bg-stone-100 text-stone-700 border-stone-200'}>
      <span className={cn('h-1.5 w-1.5 rounded-full', dotStyles[status] || 'bg-stone-400')} />
      {status}
    </Badge>
  );
}

export function ConditionBadge({ condition }: { condition: GarmentCondition }) {
  const map: Record<GarmentCondition, string> = {
    Mint: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Excellent: 'bg-[#C6A16B]/15 text-[#7A5B2B] border-[#C6A16B]/30',
    Good: 'bg-sky-50 text-sky-800 border-sky-200',
    Fair: 'bg-amber-50 text-amber-800 border-amber-200',
    'Needs Repair': 'bg-rose-50 text-rose-800 border-rose-200',
  };
  return <Badge className={map[condition]}>{condition}</Badge>;
}

/* ── Dialog / Modal ─────────────────────────────────────── */
export function Modal({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
  size = 'lg',
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  footer?: React.ReactNode;
}) {
  const widths = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-5xl',
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#101929]/55 backdrop-blur-xs transition-opacity data-[state=open]:animate-in data-[state=closed]:animate-out no-print" />
        <DialogPrimitive.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-1.5rem)] max-h-[90vh] flex flex-col rounded-2xl border border-[#E5DEC9] bg-white shadow-2xl focus:outline-none',
            widths[size]
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#EFEAE0] px-6 py-4 bg-[#FBF9F5] rounded-t-2xl no-print">
            <div>
              <DialogPrimitive.Title className="font-display text-2xl font-semibold text-[#18243A] leading-tight">
                {title}
              </DialogPrimitive.Title>
              {subtitle && (
                <DialogPrimitive.Description className="text-xs text-[#6B675E] mt-0.5">
                  {subtitle}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close className="rounded-lg p-1.5 text-[#6B675E] hover:bg-[#ECE6DA] hover:text-[#18243A] transition-colors cursor-pointer">
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>
          </div>
          <div className="overflow-y-auto flex-1 p-6">{children}</div>
          {footer && (
            <div className="border-t border-[#EFEAE0] px-6 py-3.5 bg-[#FBF9F5] rounded-b-2xl flex items-center justify-end gap-2.5 no-print">
              {footer}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/* ── Confirm Dialog ─────────────────────────────────────── */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} size="sm">
      <div className="flex gap-3.5 items-start">
        <div
          className={cn(
            'shrink-0 h-10 w-10 rounded-full flex items-center justify-center',
            destructive ? 'bg-rose-100 text-rose-700' : 'bg-[#C6A16B]/20 text-[#9A753F]'
          )}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="text-sm text-[#4A4950] leading-relaxed">{description}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          {cancelLabel}
        </Button>
        <Button
          variant={destructive ? 'destructive' : 'default'}
          onClick={() => {
            onConfirm();
            onOpenChange(false);
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

/* ── Empty State ────────────────────────────────────────── */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-2xl border border-dashed border-[#D8CEBC] bg-[#FBF9F5]">
      <div className="h-12 w-12 rounded-2xl bg-[#ECE6DA] text-[#18243A] flex items-center justify-center mb-3.5">
        {icon || <PackageOpen className="h-6 w-6" />}
      </div>
      <h4 className="font-display text-xl font-semibold text-[#18243A]">{title}</h4>
      <p className="text-sm text-[#6B675E] max-w-md mt-1">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ── Page Header ────────────────────────────────────────── */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 no-print">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A6824E] mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#18243A] leading-none">
          {title}
        </h1>
        {description && <p className="text-sm text-[#6B675E] mt-1.5 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
