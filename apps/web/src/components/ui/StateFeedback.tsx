import type { ReactNode } from 'react';

import { Button, ButtonLink } from './Button';
import { AlertCircleIcon, PackageIcon } from './Icons';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm ring-1 ring-slate-200">
        {icon ?? <PackageIcon className="h-6 w-6" />}
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-600">{description}</p>
      {actionLabel && actionHref ? (
        <ButtonLink href={actionHref} variant="outline" size="sm" className="mt-5">
          {actionLabel}
        </ButtonLink>
      ) : actionLabel && onAction ? (
        <Button onClick={onAction} variant="outline" size="sm" className="mt-5">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ title = 'Could not load data', message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/60 px-6 py-12 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-rose-600 shadow-sm ring-1 ring-rose-200">
        <AlertCircleIcon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-lg text-sm text-slate-600">{message}</p>
      {onRetry ? (
        <Button onClick={onRetry} variant="outline" size="sm" className="mt-5">
          Try again
        </Button>
      ) : null}
    </div>
  );
}
