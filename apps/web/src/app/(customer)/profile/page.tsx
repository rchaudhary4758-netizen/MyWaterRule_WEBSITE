'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { useCart } from '@/components/cart/CartProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  BriefcaseIcon,
  CalendarIcon,
  CheckBadgeIcon,
  ClipboardListIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  PackageIcon,
  WrenchIcon,
} from '@/components/ui/Icons';
import { IndiaPhoneInput } from '@/components/ui/IndiaPhoneInput';
import { listBookings } from '@/lib/api/bookings.api';
import { ApiRequestError } from '@/lib/api/client';
import { listOrders } from '@/lib/api/orders.api';
import { updateMyProfile } from '@/lib/api/users.api';
import {
  formatIndianPhoneE164,
  getIndianPhoneValidationError,
  normalizeIndianLocalDigits,
} from '@/lib/phone';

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

function getRoleBadgeLabel(role: string): string {
  if (role === 'admin') {
    return 'Administrator';
  }
  if (role === 'plumber') {
    return 'Verified Plumber';
  }
  return 'Valued Member';
}

export default function UserProfilePage() {
  const router = useRouter();
  const { user, isLoading, setUser, logout } = useAuth();
  const { totalItems } = useCart();

  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [bio, setBio] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [ordersCount, setOrdersCount] = useState<number | null>(null);
  const [bookingsCount, setBookingsCount] = useState<number | null>(null);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login?next=/profile');
    }
  }, [isLoading, user, router]);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhoneNumber(normalizeIndianLocalDigits(user.phoneNumber));
      setAvatarUrl(user.avatarUrl ?? '');
      setBusinessName(user.businessName ?? '');
      setBio(user.bio ?? '');
    }
  }, [user]);

  useEffect(() => {
    if (!user || user.role === 'plumber') {
      return;
    }

    let cancelled = false;
    void Promise.all([listOrders(), listBookings()])
      .then(([ordersRes, bookingsRes]) => {
        if (!cancelled) {
          setOrdersCount(ordersRes.pagination?.totalItems ?? ordersRes.items.length);
          setBookingsCount(bookingsRes.pagination?.totalItems ?? bookingsRes.items.length);
        }
      })
      .catch(() => {
        // Non-blocking hub counts; keep profile usable if fetch fails.
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const phoneError = getIndianPhoneValidationError(phoneNumber);
    if (phoneError) {
      setErrorMessage(phoneError);
      return;
    }

    const trimmedAvatar = avatarUrl.trim();
    if (trimmedAvatar) {
      try {
        const parsed = new URL(trimmedAvatar);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setErrorMessage('Profile photo URL must start with http:// or https://');
          return;
        }
      } catch {
        setErrorMessage('Please enter a valid profile photo URL.');
        return;
      }
    }

    setIsSaving(true);
    try {
      const updatedUser = await updateMyProfile({
        fullName: fullName.trim(),
        phoneNumber: formatIndianPhoneE164(phoneNumber),
        avatarUrl: trimmedAvatar,
        businessName: businessName.trim(),
        bio: bio.trim(),
      });
      setUser(updatedUser);
      setSuccessMessage('Your profile and business details are saved!');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Unable to update your profile right now. Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLogout() {
    await logout();
    router.push('/');
  }

  if (isLoading || !user) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-48 animate-pulse rounded-3xl bg-slate-100" />
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      </div>
    );
  }

  const firstName = user.fullName.trim().split(/\s+/)[0] || user.fullName;
  const previewAvatar = avatarUrl.trim();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Warm welcoming home banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 p-6 text-white shadow-lg sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-brass-500/15 blur-3xl"
        />

        <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            {previewAvatar ? (
              <img
                src={previewAvatar}
                alt={user.fullName}
                className="h-24 w-24 rounded-full object-cover ring-4 ring-brass-400/70 shadow-lg sm:h-28 sm:w-28"
              />
            ) : (
              <span className="flex h-24 w-24 items-center justify-center rounded-full bg-white/15 text-2xl font-bold text-brass-400 ring-4 ring-white/20 sm:h-28 sm:w-28 sm:text-3xl">
                {getUserInitials(user.fullName)}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-100 ring-1 ring-inset ring-white/20">
                <CheckBadgeIcon className="h-3.5 w-3.5 text-brass-400" />
                {getRoleBadgeLabel(user.role)}
              </span>
              {user.isEmailVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-medium text-emerald-200 ring-1 ring-inset ring-emerald-400/40">
                  <CheckBadgeIcon className="h-3.5 w-3.5" />
                  Email Verified
                </span>
              ) : null}
              {user.businessName ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brass-500/20 px-3 py-1 text-xs font-medium text-brass-200 ring-1 ring-inset ring-brass-400/40">
                  <BriefcaseIcon className="h-3.5 w-3.5" />
                  {user.businessName}
                </span>
              ) : null}
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Welcome home, <span className="text-brand-300">{firstName}</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
              This is your personal space on <strong className="text-white">my_waterRule</strong>.
              Manage your profile photo, business details, cart, orders, and plumber bookings — all
              comfortably under one roof.
            </p>
            {user.bio ? (
              <p className="mt-3 max-w-xl border-l-2 border-brass-400/70 pl-3 text-xs italic leading-relaxed text-brand-100/90 sm:text-sm">
                &ldquo;{user.bio}&rdquo;
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* Quick-access personal hub cards */}
      {user.role === 'plumber' ? (
        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/plumber/dashboard"
            className="group flex flex-col justify-between rounded-2xl border border-brand-800 bg-brand-900 p-5 text-white shadow-xs transition-all hover:-translate-y-0.5 hover:bg-brand-800"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-brass-400">
              <LayoutDashboardIcon className="h-5 w-5" />
            </span>
            <div className="mt-4">
              <h2 className="inline-flex items-center gap-1 text-sm font-semibold text-white">
                Plumber Dashboard
                <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </h2>
              <p className="mt-0.5 text-xs text-brand-100/80">Stats, availability &amp; overview</p>
            </div>
          </Link>

          <Link
            href="/plumber/bookings"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brass-50 text-brass-600">
              <ClipboardListIcon className="h-5 w-5" />
            </span>
            <div className="mt-4">
              <h2 className="text-sm font-semibold text-brand-900 group-hover:text-brand-700">
                Assigned Jobs
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Approve, deny &amp; see your payout</p>
            </div>
          </Link>

          <Link
            href="/plumber/profile"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <WrenchIcon className="h-5 w-5" />
            </span>
            <div className="mt-4">
              <h2 className="text-sm font-semibold text-brand-900 group-hover:text-brand-700">
                Plumber Profile &amp; Fee
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Skills, areas &amp; availability</p>
            </div>
          </Link>
        </section>
      ) : (
        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/cart"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <PackageIcon className="h-5 w-5" />
              </span>
              {totalItems > 0 ? <Badge tone="blue">{totalItems} items</Badge> : null}
            </div>
            <div className="mt-4">
              <h2 className="text-sm font-semibold text-brand-900 group-hover:text-brand-700">
                My Cart
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Review items &amp; checkout</p>
            </div>
          </Link>

          <Link
            href="/orders"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <ClipboardListIcon className="h-5 w-5" />
              </span>
              {ordersCount !== null && ordersCount > 0 ? (
                <Badge tone="blue">
                  {ordersCount} {ordersCount === 1 ? 'order' : 'orders'}
                </Badge>
              ) : null}
            </div>
            <div className="mt-4">
              <h2 className="text-sm font-semibold text-brand-900 group-hover:text-brand-700">
                My Orders
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Product orders &amp; history</p>
            </div>
          </Link>

          <Link
            href="/bookings"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brass-50 text-brass-600">
                <CalendarIcon className="h-5 w-5" />
              </span>
              {bookingsCount !== null && bookingsCount > 0 ? (
                <Badge tone="warning">
                  {bookingsCount} {bookingsCount === 1 ? 'booking' : 'bookings'}
                </Badge>
              ) : null}
            </div>
            <div className="mt-4">
              <h2 className="text-sm font-semibold text-brand-900 group-hover:text-brand-700">
                My Bookings
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Plumber service status</p>
            </div>
          </Link>

          {user.role === 'admin' ? (
            <Link
              href="/admin/dashboard"
              className="group flex flex-col justify-between rounded-2xl border border-brand-800 bg-brand-900 p-5 text-white shadow-xs transition-all hover:-translate-y-0.5 hover:bg-brand-800"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-brass-400">
                <LayoutDashboardIcon className="h-5 w-5" />
              </span>
              <div className="mt-4">
                <h2 className="inline-flex items-center gap-1 text-sm font-semibold text-white">
                  Admin Panel
                  <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </h2>
                <p className="mt-0.5 text-xs text-brand-100/80">Manage store &amp; staff</p>
              </div>
            </Link>
          ) : (
            <Link
              href="/plumbers"
              className="group flex flex-col justify-between rounded-2xl border border-brass-200/80 bg-brass-50/70 p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brass-400"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brass-600 shadow-xs">
                <WrenchIcon className="h-5 w-5" />
              </span>
              <div className="mt-4">
                <h2 className="inline-flex items-center gap-1 text-sm font-semibold text-brand-900">
                  Book a Specialist
                  <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">Master plumbers unlocked</p>
              </div>
            </Link>
          )}
        </section>
      )}

      {/* Profile & Business settings form */}
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-brand-900">
            Profile &amp; Business Details
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Set your display picture, contact details, and optional business name. Changes save
            directly to your account.
          </p>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
          >
            <CheckBadgeIcon className="h-4 w-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        ) : null}

        <form onSubmit={(event) => void handleSaveProfile(event)} className="mt-6 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-full-name"
                className="block text-sm font-medium text-slate-700"
              >
                Full name
              </label>
              <input
                id="profile-full-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-brand-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-sm font-medium text-slate-700">
                Mobile number
              </label>
              <IndiaPhoneInput id="profile-phone" value={phoneNumber} onChange={setPhoneNumber} />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-sm font-medium text-slate-700">
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                value={user.email}
                readOnly
                disabled
                className="mt-1.5 h-10 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="profile-business"
                className="block text-sm font-medium text-slate-700"
              >
                Business / company name <span className="text-slate-400">(optional)</span>
              </label>
              <input
                id="profile-business"
                type="text"
                maxLength={120}
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
                placeholder="e.g., Sharma Sanitary & Hardware"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-brand-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="profile-avatar" className="block text-sm font-medium text-slate-700">
                Profile photo (DP) URL <span className="text-slate-400">(optional)</span>
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  id="profile-avatar"
                  type="url"
                  maxLength={500}
                  value={avatarUrl}
                  onChange={(event) => setAvatarUrl(event.target.value)}
                  placeholder="https://example.com/your-photo.jpg"
                  className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm text-brand-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                {avatarUrl ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => setAvatarUrl('')}
                  >
                    Remove photo
                  </Button>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Paste any direct image link (`https://...`) to preview your DP right above.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="profile-bio" className="block text-sm font-medium text-slate-700">
                About you or your business <span className="text-slate-400">(optional)</span>
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={400}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Share a short note about your home, property, or plumbing business..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-brand-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              <p className="mt-1 text-right text-xs text-slate-400">{bio.length}/400</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <Button type="submit" variant="primary" size="md" disabled={isSaving}>
              {isSaving ? 'Saving changes...' : 'Save profile changes'}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => void handleLogout()}
              className="border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOutIcon className="h-4 w-4" />
              Log out
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
