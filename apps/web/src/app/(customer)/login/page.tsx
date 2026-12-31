'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/Button';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  DropletLogoIcon,
  WrenchIcon,
} from '@/components/ui/Icons';
import { loginUser } from '@/lib/api/auth.api';
import { ApiRequestError } from '@/lib/api/client';

function getSafeRedirectPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/';
  }
  return rawNext;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const user = await loginUser({ email: email.trim(), password });
      setUser(user);
      const explicitNext = searchParams.get('next');
      if (user.role === 'admin' && (!explicitNext || explicitNext === '/')) {
        router.push('/admin/dashboard');
      } else if (user.role === 'plumber' && (!explicitNext || explicitNext === '/')) {
        router.push('/plumber/dashboard');
      } else {
        router.push(getSafeRedirectPath(explicitNext));
      }
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Unable to log in right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:px-6">
      <div className="animate-fade-in-up rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-900 text-brass-400 shadow-sm">
            <DropletLogoIcon className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-brand-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-600">
            Log in to your <span className="font-medium text-brand-900">my_waterRule</span> account.
          </p>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
          >
            <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <form onSubmit={(event) => void handlePasswordSubmit(event)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@gmail.com"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-brand-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-brand-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
            {isSubmitting ? 'Signing in...' : 'Log in'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="font-semibold text-brand-600 hover:text-brand-700">
            Create one
          </Link>
        </p>

        <div className="mt-6 border-t border-slate-200 pt-5">
          <p className="text-center text-xs font-medium text-slate-500">
            Are you a my_waterRule service specialist?
          </p>
          <Link
            href="/plumber/login"
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-brand-900/15 bg-brand-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-800"
          >
            <WrenchIcon className="h-4 w-4 text-brass-400" />
            <span>Plumber Login (4-digit PIN)</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginFormContent />
    </Suspense>
  );
}
