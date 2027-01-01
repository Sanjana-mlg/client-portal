import React from 'react';
import { cn } from '@/lib/utils';

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('rounded-xl border border-slate-200 bg-white p-5 shadow-sm', className)}>
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = 'slate',
}: {
  children: React.ReactNode;
  tone?: 'slate' | 'blue' | 'green' | 'amber' | 'red';
}) {
  const styles: Record<string, string> = {
    slate: 'bg-slate-100 text-slate-700',
    blue: 'bg-sky-50 text-sky-700',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-rose-50 text-rose-700',
  };
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', styles[tone])}>
      {children}
    </span>
  );
}

export function Button({
  children,
  className,
  variant = 'primary',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost';
}) {
  const variants: Record<string, string> = {
    primary: 'bg-[#0F2C43] text-white hover:bg-[#173f5e]',
    secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
    ghost: 'text-slate-600 hover:bg-slate-100',
  };
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        className
      )}
    >
      {children}
    </button>
  );
}

export function PagePlaceholder({
  title,
  description,
  owner,
  nextHint,
}: {
  title: string;
  description: string;
  owner: 'Admin' | 'Client';
  nextHint: string;
}) {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
          <Badge tone={owner === 'Admin' ? 'blue' : 'green'}>{owner} Module</Badge>
        </div>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>
      <Card className="border-dashed bg-slate-50">
        <p className="text-sm font-medium text-slate-800">Ready to build</p>
        <p className="mt-1 text-sm text-slate-600">{nextHint}</p>
      </Card>
    </div>
  );
}
