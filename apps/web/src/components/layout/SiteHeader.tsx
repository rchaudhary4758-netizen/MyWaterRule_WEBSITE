'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { useCart } from '@/components/cart/CartProvider';
import { Button, ButtonLink } from '@/components/ui/Button';
import {
  CalendarIcon,
  ClipboardListIcon,
  CloseIcon,
  DropletLogoIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  PackageIcon,
  UserIcon,
  WrenchIcon,
} from '@/components/ui/Icons';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/products', label: 'Products' },
  { href: '/plumbers', label: 'Plumbers' },
  { href: '/about', label: 'About' },
];

function getUserInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) {
    return 'U';
  }
  const last = parts[parts.length - 1];
  if (parts.length === 1 || !last) {
    return first.slice(0, 2).toUpperCase();
  }
  return `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase() || 'U';
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const { totalItems } = useCart();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  async function handleLogout() {
    await logout();
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
    router.push('/');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      {user?.role === 'admin' ? (
        <div className="bg-brand-950 text-brand-100">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <LayoutDashboardIcon className="h-3.5 w-3.5 text-brass-400" />
              Signed in as <strong className="text-white">Administrator</strong> — Browse &amp;
              Quick-Manage Mode
            </span>
            <div className="flex items-center gap-4">
              <Link
                href="/admin/products"
                className="font-medium text-brand-100 transition-colors hover:text-brass-400"
              >
                Stock &amp; Products
              </Link>
              <Link
                href="/admin/bookings"
                className="font-medium text-brand-100 transition-colors hover:text-brass-400"
              >
                Bookings
              </Link>
              <Link
                href="/about"
                className="font-medium text-brand-100 transition-colors hover:text-brass-400"
              >
                Edit About
              </Link>
              <Link
                href="/admin/dashboard"
                className="font-semibold text-brass-400 transition-colors hover:text-brass-200"
              >
                Open Admin Panel →
              </Link>
            </div>
          </div>
        </div>
      ) : user?.role === 'plumber' ? (
        <div className="bg-brand-900 text-brand-100">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <WrenchIcon className="h-3.5 w-3.5 text-brass-400" />
              Signed in as <strong className="text-white">Verified Plumber</strong>
            </span>
            <div className="flex items-center gap-4">
              <Link
                href="/plumber/bookings"
                className="font-medium text-brand-100 transition-colors hover:text-brass-400"
              >
                My Jobs
              </Link>
              <Link
                href="/plumber/dashboard"
                className="font-semibold text-brass-400 transition-colors hover:text-brass-200"
              >
                Open Plumber Panel →
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-brand-900 transition-opacity hover:opacity-85"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-900 text-brass-400 shadow-sm ring-1 ring-brand-700/30">
            <DropletLogoIcon className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">
            my_<span className="text-brand-600">waterRule</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const isActive = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-brand-900'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop right area: Role Panel link (admin/plumber) + sleek User menu */}
        <div className="hidden items-center gap-2.5 md:flex">
          {isLoading ? (
            <div className="h-9 w-28 animate-pulse rounded-lg bg-slate-100" />
          ) : user ? (
            <>
              {user.role === 'admin' ? (
                <Link
                  href="/admin/dashboard"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-900 px-3.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-brand-800"
                >
                  <LayoutDashboardIcon className="h-4 w-4 text-brass-400" />
                  Admin
                </Link>
              ) : user.role === 'plumber' ? (
                <Link
                  href="/plumber/dashboard"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-900 px-3.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-brand-800"
                >
                  <WrenchIcon className="h-4 w-4 text-brass-400" />
                  Plumber Panel
                </Link>
              ) : null}

              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen((prev) => !prev)}
                  aria-label="Open account menu"
                  aria-expanded={isUserMenuOpen}
                  aria-haspopup="menu"
                  className="relative inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 text-sm font-medium text-brand-900 shadow-xs transition-all hover:border-brand-300 hover:bg-brand-50/50"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="h-8 w-8 rounded-full object-cover ring-1 ring-brand-200"
                    />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-900 text-xs font-semibold text-brass-400">
                      {getUserInitials(user.fullName)}
                    </span>
                  )}
                  <span className="max-w-[120px] truncate">{user.fullName.split(' ')[0]}</span>
                  {user.role === 'customer' && totalItems > 0 ? (
                    <span
                      aria-label={`${totalItems} items in cart`}
                      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-semibold tabular-nums text-white"
                    >
                      {totalItems}
                    </span>
                  ) : null}
                </button>

                {isUserMenuOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2.5 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
                  >
                    <div className="bg-gradient-to-br from-brand-900 to-brand-800 px-4 py-4 text-white">
                      <div className="flex items-center gap-3">
                        {user.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={user.fullName}
                            className="h-11 w-11 rounded-full object-cover ring-2 ring-brass-400/70"
                          />
                        ) : (
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-semibold text-brass-400 ring-1 ring-white/25">
                            {getUserInitials(user.fullName)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">
                            {user.fullName}
                          </p>
                          <p className="truncate text-xs text-brass-200">
                            {user.role === 'plumber'
                              ? 'Verified Plumber · Staff'
                              : user.role === 'admin'
                                ? 'Administrator'
                                : user.businessName
                                  ? user.businessName
                                  : user.email}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-2">
                      {user.role === 'admin' ? (
                        <>
                          <Link
                            href="/admin/dashboard"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-900 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <LayoutDashboardIcon className="h-4 w-4 text-brass-600" />
                            <span>Admin Dashboard</span>
                          </Link>
                          <Link
                            href="/admin/products"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <PackageIcon className="h-4 w-4 text-brand-600" />
                            <span>Products &amp; Stock</span>
                          </Link>
                          <Link
                            href="/admin/bookings"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <CalendarIcon className="h-4 w-4 text-brand-600" />
                            <span>Manage Bookings</span>
                          </Link>
                          <Link
                            href="/admin/plumbers"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <WrenchIcon className="h-4 w-4 text-brand-600" />
                            <span>Manage Plumbers</span>
                          </Link>
                          <Link
                            href="/profile"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <UserIcon className="h-4 w-4 text-brand-600" />
                            <span>Account &amp; DP</span>
                          </Link>
                        </>
                      ) : user.role === 'plumber' ? (
                        <>
                          <Link
                            href="/plumber/dashboard"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-900 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <LayoutDashboardIcon className="h-4 w-4 text-brass-600" />
                            <span>Plumber Dashboard</span>
                          </Link>

                          <Link
                            href="/plumber/bookings"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <ClipboardListIcon className="h-4 w-4 text-brand-600" />
                            <span>Assigned Jobs</span>
                          </Link>

                          <Link
                            href="/plumber/profile"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <WrenchIcon className="h-4 w-4 text-brand-600" />
                            <span>Plumber Profile &amp; Fee</span>
                          </Link>

                          <Link
                            href="/profile"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <UserIcon className="h-4 w-4 text-brand-600" />
                            <span>Account &amp; DP</span>
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link
                            href="/profile"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-brand-900 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <UserIcon className="h-4 w-4 text-brand-600" />
                            <span>My Profile &amp; Business</span>
                          </Link>

                          <Link
                            href="/cart"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <PackageIcon className="h-4 w-4 text-brand-600" />
                              Cart
                            </span>
                            {totalItems > 0 ? (
                              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold tabular-nums text-white">
                                {totalItems}
                              </span>
                            ) : null}
                          </Link>

                          <Link
                            href="/orders"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <ClipboardListIcon className="h-4 w-4 text-brand-600" />
                            <span>Orders</span>
                          </Link>

                          <Link
                            href="/bookings"
                            role="menuitem"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <CalendarIcon className="h-4 w-4 text-brand-600" />
                            <span>Bookings</span>
                          </Link>
                        </>
                      )}

                      <div className="my-1.5 border-t border-slate-100" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleLogout()}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
                      >
                        <LogOutIcon className="h-4 w-4" />
                        <span>Log out</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Link
                href="/cart"
                aria-label={`Shopping cart (${totalItems} items)`}
                className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
              >
                <PackageIcon className="h-4 w-4" />
                <span>Cart</span>
                {totalItems > 0 ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-semibold tabular-nums text-white">
                    {totalItems}
                  </span>
                ) : null}
              </Link>
              <ButtonLink href="/login" variant="ghost" size="sm">
                Log in
              </ButtonLink>
              <ButtonLink href="/signup" variant="primary" size="sm">
                Sign up
              </ButtonLink>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMobileMenuOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden"
        >
          {isMobileMenuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>

      {isMobileMenuOpen ? (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            {user?.role === 'admin' ? (
              <Link
                href="/admin/dashboard"
                onClick={() => setIsMobileMenuOpen(false)}
                className="mt-1 inline-flex items-center gap-2 rounded-lg bg-brand-900 px-3 py-2.5 text-sm font-medium text-white"
              >
                <LayoutDashboardIcon className="h-4 w-4 text-brass-400" />
                Admin
              </Link>
            ) : user?.role === 'plumber' ? (
              <Link
                href="/plumber/dashboard"
                onClick={() => setIsMobileMenuOpen(false)}
                className="mt-1 inline-flex items-center gap-2 rounded-lg bg-brand-900 px-3 py-2.5 text-sm font-medium text-white"
              >
                <WrenchIcon className="h-4 w-4 text-brass-400" />
                Plumber Panel
              </Link>
            ) : null}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-slate-200 pt-4">
            {user ? (
              <>
                <div className="flex items-center gap-3 rounded-xl bg-brand-50/70 px-3 py-2.5">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="h-10 w-10 rounded-full object-cover ring-1 ring-brand-200"
                    />
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-900 text-xs font-semibold text-brass-400">
                      {getUserInitials(user.fullName)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-brand-900">{user.fullName}</p>
                    <p className="truncate text-xs text-slate-500">
                      {user.role === 'plumber'
                        ? 'Verified Plumber · Staff'
                        : user.role === 'admin'
                          ? 'Administrator'
                          : user.businessName
                            ? user.businessName
                            : user.email}
                    </p>
                  </div>
                </div>

                {user.role === 'admin' ? (
                  <>
                    <Link
                      href="/admin/dashboard"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-brand-900 hover:bg-slate-100"
                    >
                      <LayoutDashboardIcon className="h-4 w-4 text-brass-600" />
                      Admin Dashboard
                    </Link>
                    <Link
                      href="/admin/products"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <PackageIcon className="h-4 w-4 text-brand-600" />
                      Products &amp; Stock
                    </Link>
                    <Link
                      href="/admin/bookings"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <CalendarIcon className="h-4 w-4 text-brand-600" />
                      Manage Bookings
                    </Link>
                    <Link
                      href="/admin/plumbers"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <WrenchIcon className="h-4 w-4 text-brand-600" />
                      Manage Plumbers
                    </Link>
                    <Link
                      href="/profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <UserIcon className="h-4 w-4 text-brand-600" />
                      Account &amp; DP
                    </Link>
                  </>
                ) : user.role === 'plumber' ? (
                  <>
                    <Link
                      href="/plumber/dashboard"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-brand-900 hover:bg-slate-100"
                    >
                      <LayoutDashboardIcon className="h-4 w-4 text-brass-600" />
                      Plumber Dashboard
                    </Link>
                    <Link
                      href="/plumber/bookings"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <ClipboardListIcon className="h-4 w-4 text-brand-600" />
                      Assigned Jobs
                    </Link>
                    <Link
                      href="/plumber/profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <WrenchIcon className="h-4 w-4 text-brand-600" />
                      Plumber Profile &amp; Fee
                    </Link>
                    <Link
                      href="/profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <UserIcon className="h-4 w-4 text-brand-600" />
                      Account &amp; DP
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <UserIcon className="h-4 w-4 text-brand-600" />
                      My Profile &amp; Business
                    </Link>
                    <Link
                      href="/cart"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center gap-2">
                        <PackageIcon className="h-4 w-4 text-brand-600" />
                        Cart
                      </span>
                      {totalItems > 0 ? (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold tabular-nums text-white">
                          {totalItems}
                        </span>
                      ) : null}
                    </Link>
                    <Link
                      href="/orders"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <ClipboardListIcon className="h-4 w-4 text-brand-600" />
                      Orders
                    </Link>
                    <Link
                      href="/bookings"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <CalendarIcon className="h-4 w-4 text-brand-600" />
                      Bookings
                    </Link>
                  </>
                )}
                <Button
                  variant="outline"
                  onClick={() => void handleLogout()}
                  className="mt-1 border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                >
                  <LogOutIcon className="h-4 w-4" />
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Link
                  href="/cart"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <span className="inline-flex items-center gap-2">
                    <PackageIcon className="h-4 w-4" />
                    Cart
                  </span>
                  {totalItems > 0 ? (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold tabular-nums text-white">
                      {totalItems}
                    </span>
                  ) : null}
                </Link>
                <ButtonLink href="/login" variant="outline" className="w-full">
                  Log in
                </ButtonLink>
                <ButtonLink href="/signup" variant="primary" className="w-full">
                  Sign up
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
