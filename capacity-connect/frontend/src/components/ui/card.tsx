import type { HTMLAttributes, ReactNode } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={twMerge(clsx('rounded-xl border border-slate-200 bg-white shadow-sm', className))} {...props}>{children}</div>;
}
export function CardHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div>
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
export function CardBody({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={twMerge(clsx('p-5', className))} {...props}>{children}</div>;
}
