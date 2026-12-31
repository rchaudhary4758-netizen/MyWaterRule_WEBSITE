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
  PackageIcon,
  ShieldCheckIcon,
  UserIcon,
  WrenchIcon,
} from '@/components/ui/Icons';

const ADMIN_NAV_ITEMS = [
  { href: '/admin/dashboard', label: 'Dashboard' },
  { href: '/admin/products', label: 'Products' },
  { href: '/admin/plumbers', label: 'Plumbers' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/bookings', label: 'Bookings' },
  { href: '/admin/users', label: 'Users' },
];

function buildBreadcrumbs(pathname: string): Array<{ label: string; href: string }> {
  const segments = pathname.split('/').filter(Boolean);
  const crumbs: Array<{ label: string; href: string }> = [];
  let accumulated = '';

  for (const segment of segments) {
    accumulated += `/${segment}`;
    const label =
      segment === 'new'
        ? 'New Product'
        : segment === 'edit'
          ? 'Edit'
          : segment.length > 18
            ? 'Details'
            : segment.charAt(0).toUpperCase() + segment.slice(1);
    crumbs.push({ label, href: accumulated });
  }

  return crumbs;
}

interface AdminShellProps {
  children: ReactNode;
}

export function AdminShell({ children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const breadcrumbs = buildBreadcrumbs(pathname);

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
          <p className="text-sm text-slate-600">Verifying admin session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <ShieldCheckIcon className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Admin Sign-In Required</h1>
          <p className="mt-2 text-sm text-slate-600">
            Please sign in with an administrator account to access the my_waterRule admin panel.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <ButtonLink href={`/login?next=${encodeURIComponent(pathname)}`} variant="primary">
              Log in as admin
            </ButtonLink>
            <ButtonLink href="/" variant="outline">
              Back to storefront
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <ShieldCheckIcon className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Access Restricted</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your account (<span className="font-medium text-slate-900">{user.role}</span>) does not
            have administrator privileges.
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
    <nav aria-label="Admin navigation" className="space-y-1 px-3 py-4">
      {ADMIN_NAV_ITEMS.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {item.label === 'Products' ? (
              <PackageIcon className="h-4 w-4" />
            ) : item.label === 'Bookings' ? (
              <WrenchIcon className="h-4 w-4" />
            ) : item.label === 'Users' ? (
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
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-900 text-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-800 px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <DropletLogoIcon className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="text-sm font-semibold leading-tight tracking-tight">my_waterRule</p>
            <p className="text-[11px] font-medium text-slate-400">Admin Console</p>
          </div>
        </div>

        <div className="flex-1">{renderNavLinks()}</div>

        <div className="border-t border-slate-800 p-4">
          <Link
            href="/"
            className="block rounded-lg border border-slate-700 px-3 py-2 text-center text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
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
          <aside className="relative z-10 flex w-64 flex-col bg-slate-900 text-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
              <span className="text-sm font-semibold">my_waterRule Admin</span>
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setIsSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1">{renderNavLinks(() => setIsSidebarOpen(false))}</div>
            <div className="border-t border-slate-800 p-4">
              <Link
                href="/"
                onClick={() => setIsSidebarOpen(false)}
                className="block rounded-lg border border-slate-700 px-3 py-2 text-center text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                View customer storefront
              </Link>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main content area */}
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
            <Badge tone="blue" className="hidden sm:inline-flex">
              Admin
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
