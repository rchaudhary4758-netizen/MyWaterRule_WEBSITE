'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { ButtonLink } from '@/components/ui/Button';
import { ArrowRightIcon } from '@/components/ui/Icons';

export function PlumberCtaActions() {
  const { user, isLoading } = useAuth();

  const outlineButtonClass =
    'border-white/25 bg-transparent text-white hover:border-brass-400/60 hover:bg-white/10 hover:text-white';

  return (
    <div className="mt-7 flex flex-wrap gap-3">
      <ButtonLink
        href={user?.role === 'admin' ? '/admin/plumbers' : '/plumbers'}
        variant="primary"
        size="lg"
      >
        {user?.role === 'admin' ? 'Manage plumbers' : 'Explore plumbers'}
        <ArrowRightIcon className="h-4 w-4" />
      </ButtonLink>

      {!isLoading && user ? (
        <ButtonLink href="/products" variant="outline" size="lg" className={outlineButtonClass}>
          Browse products
        </ButtonLink>
      ) : (
        <ButtonLink href="/signup" variant="outline" size="lg" className={outlineButtonClass}>
          Create customer account
        </ButtonLink>
      )}
    </div>
  );
}
