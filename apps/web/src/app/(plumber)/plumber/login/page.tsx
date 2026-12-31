'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/Button';
import { AlertCircleIcon, ShieldCheckIcon, WrenchIcon } from '@/components/ui/Icons';
import { IndiaPhoneInput } from '@/components/ui/IndiaPhoneInput';
import { loginPlumberWithPin } from '@/lib/api/auth.api';
import { ApiRequestError } from '@/lib/api/client';
import { formatIndianPhoneE164, getIndianPhoneValidationError } from '@/lib/phone';

export default function PlumberPinLoginPage() {
  const router = useRouter();
  const { user, setUser, isLoading } = useAuth();

  const [phoneDigits, setPhoneDigits] = useState('');
  const [secretPin, setSecretPin] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && user?.role === 'plumber') {
      router.replace('/plumber/dashboard');
    }
  }, [isLoading, user, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasSubmitted(true);
    setErrorMessage(null);

    const phoneError = getIndianPhoneValidationError(phoneDigits);
    if (phoneError) {
      setErrorMessage(phoneError);
      return;
    }

    if (!/^\d{4}$/.test(secretPin)) {
      setErrorMessage('Please enter your 4-digit secret PIN.');
      return;
    }

    setIsSubmitting(true);
    try {
      const authenticatedUser = await loginPlumberWithPin({
        phoneNumber: formatIndianPhoneE164(phoneDigits),
        secretPin,
      });
      setUser(authenticatedUser);
      router.push('/plumber/dashboard');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Unable to sign in right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 px-4 py-12">
      <div className="animate-fade-in-up w-full max-w-md rounded-3xl border border-white/15 bg-white p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-900 text-brass-400 shadow-sm">
            <WrenchIcon className="h-6 w-6" />
          </span>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brass-50 px-3 py-1 text-xs font-semibold text-brass-600 ring-1 ring-inset ring-brass-200">
            <ShieldCheckIcon className="h-3.5 w-3.5" />
            Staff Portal · PIN Protected
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-brand-900">
            Plumber Panel Login
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your registered mobile number and 4-digit secret PIN provided by Admin.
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

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="plumber-phone" className="block text-sm font-medium text-slate-700">
              Registered mobile number
            </label>
            <IndiaPhoneInput
              id="plumber-phone"
              value={phoneDigits}
              onChange={setPhoneDigits}
              showValidationHint={hasSubmitted}
            />
          </div>

          <div>
            <label htmlFor="plumber-pin" className="block text-sm font-medium text-slate-700">
              4-digit secret PIN
            </label>
            <input
              id="plumber-pin"
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={4}
              value={secretPin}
              onChange={(event) => setSecretPin(event.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="••••"
              className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-4 text-center text-lg font-bold tracking-[0.6em] tabular-nums text-brand-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? 'Verifying PIN...' : 'Open Plumber Panel'}
          </Button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
          <Link href="/" className="font-medium text-brand-600 hover:text-brand-700">
            ← Back to storefront
          </Link>
          <Link href="/login" className="font-medium text-slate-600 hover:text-brand-700">
            Email login
          </Link>
        </div>
      </div>
    </div>
  );
}
