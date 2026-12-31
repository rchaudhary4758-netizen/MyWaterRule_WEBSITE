'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import {
  CloseIcon,
  DropletLogoIcon,
  MenuIcon,
  ShieldCheckIcon,
  UserIcon,
  WrenchIcon,
} from '@/components/ui/Icons';

const PLUMBER_NAV_ITEMS = [
  { href: '/plumber/dashboard', label: 'Dashboard' },
  { href: '/plumber/bookings', label: 'Bookings' },
  { href: '/plumber/profile', label: 'My Profile' },
];

function buildBreadcrumbs(pathname: string): Array<{ label: string; href: string }> {
  const segments = pathname.split('/').filter(Boolean);
  const crumbs: Array<{ label: string; href: string }> = [];
  let accumulated = '';

  for (const segment of segments) {
    accumulated += `/${segment}`;
    const label =
      segment.length > 18 ? 'Details' : segment.charAt(0).toUpperCase() + segment.slice(1);
    crumbs.push({ label, href: accumulated });
  }

  return crumbs;
}

interface PlumberShellProps {
  children: ReactNode;
}

export function PlumberShell({ children }: PlumberShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const breadcrumbs = buildBreadcrumbs(pathname);

  if (pathname === '/plumber/login') {
    return <>{children}</>;
  }

  async function handleLogout() {
    await logout();
    router.push('/plumber/login');
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
          <p className="text-sm text-slate-600">Verifying plumber session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <WrenchIcon className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Plumber Sign-In Required</h1>
          <p className="mt-2 text-sm text-slate-600">
            Please sign in with your registered mobile number and 4-digit secret PIN to open your
            plumber workspace.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <ButtonLink href="/plumber/login" variant="primary">
              Plumber PIN Login
            </ButtonLink>
            <ButtonLink href="/" variant="outline">
              Back to storefront
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  if (user.role !== 'plumber') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <ShieldCheckIcon className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Access Restricted</h1>
          <p className="mt-2 text-sm text-slate-600">
            This portal is only available to{' '}
            <span className="font-medium text-slate-900">plumber</span> accounts. Your current role
            is <span className="font-medium text-slate-900">{user.role}</span>.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <ButtonLink href="/" variant="primary">
              Return to storefront
            </ButtonLink>
            <Button variant="outline" onClick={() => void handleLogout()}>
              Log out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Plumber navigation" className="space-y-1 px-3 py-4">
      {PLUMBER_NAV_ITEMS.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {item.label === 'Bookings' ? (
              <WrenchIcon className="h-4 w-4" />
            ) : item.label === 'My Profile' ? (
              <UserIcon className="h-4 w-4" />
            ) : (
              <ShieldCheckIcon className="h-4 w-4" />
            )}
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <DropletLogoIcon className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="text-sm font-semibold leading-tight tracking-tight text-slate-900">
              my_waterRule
            </p>
            <p className="text-[11px] font-medium text-blue-600">Plumber Workspace</p>
          </div>
        </div>

        <div className="flex-1">{renderNavLinks()}</div>

        <div className="border-t border-slate-200 p-4">
          <Link
            href="/"
            className="block rounded-lg border border-slate-200 px-3 py-2 text-center text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            View customer storefront
          </Link>
        </div>
      </aside>

      {/* Mobile sidebar drawer */}
      {isSidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setIsSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <span className="text-sm font-semibold text-slate-900">Plumber Workspace</span>
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setIsSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1">{renderNavLinks(() => setIsSidebarOpen(false))}</div>
            <div className="border-t border-slate-200 p-4">
              <Link
                href="/"
                onClick={() => setIsSidebarOpen(false)}
                className="block rounded-lg border border-slate-200 px-3 py-2 text-center text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                View customer storefront
              </Link>
            </div>
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open sidebar"
              onClick={() => setIsSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <MenuIcon className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <div key={crumb.href} className="flex min-w-0 items-center gap-1.5">
                    {index > 0 ? <span className="text-slate-300">/</span> : null}
                    {isLast ? (
                      <span className="truncate font-semibold text-slate-900">{crumb.label}</span>
                    ) : (
                      <Link
                        href={crumb.href}
                        className="truncate text-slate-500 transition-colors hover:text-blue-600"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Badge tone="warning" className="hidden sm:inline-flex">
              Plumber
            </Badge>
            <span className="hidden text-sm font-medium text-slate-700 md:inline">
              {user.fullName}
            </span>
            <Button variant="outline" size="sm" onClick={() => void handleLogout()}>
              Log out
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
