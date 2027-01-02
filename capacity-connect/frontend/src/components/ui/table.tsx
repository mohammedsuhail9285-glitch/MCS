import type { HTMLAttributes, TdHTMLAttributes, ReactNode } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function Table({ headers, children, className }: { headers: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={twMerge(clsx('w-full overflow-x-auto cc-scroll', className))}>
      <table className="w-full min-w-[520px] border-collapse text-sm">
        <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          {headers.map((h, i) => <th key={i} className="px-4 py-3">{h}</th>)}
        </tr></thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}
export function Tr({ children, className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={twMerge(clsx('hover:bg-slate-50/60', className))} {...props}>{children}</tr>;
}
export function Td({ children, className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={twMerge(clsx('px-4 py-3 text-slate-700', className))} {...props}>{children}</td>;
}
