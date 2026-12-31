'use client';

import type { PlumberDto } from '@my-water-rule/shared';
import { type FormEvent, useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { PlumberCard } from '@/components/plumbers/PlumberCard';
import { PlumberCardSkeleton } from '@/components/plumbers/PlumberCardSkeleton';
import { PlumberProfileModal } from '@/components/plumbers/PlumberProfileModal';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { CheckBadgeIcon, MapPinIcon, ShieldCheckIcon, WrenchIcon } from '@/components/ui/Icons';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { ApiRequestError } from '@/lib/api/client';
import { listMasterPlumbers, listPlumbers } from '@/lib/api/plumbers.api';

export default function PlumbersPage() {
  const { user, isLoading: isAuthLoading } = useAuth();

  const [serviceArea, setServiceArea] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);

  const [masterPlumbers, setMasterPlumbers] = useState<PlumberDto[]>([]);
  const [isLoadingMasters, setIsLoadingMasters] = useState(false);
  const [mastersError, setMastersError] = useState<string | null>(null);

  const [plumbers, setPlumbers] = useState<PlumberDto[]>([]);
  const [selectedPlumber, setSelectedPlumber] = useState<PlumberDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPlumbers = useCallback(
    async (filters: { serviceArea: string; specialization: string; availableOnly: boolean }) => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const response = await listPlumbers({
          page: 1,
          limit: 24,
          serviceArea: filters.serviceArea,
          specialization: filters.specialization,
          isAvailable: filters.availableOnly ? true : undefined,
        });
        setPlumbers(response.items);
      } catch (error) {
        if (error instanceof ApiRequestError) {
          setErrorMessage(error.message);
        } else {
          setErrorMessage('Unable to fetch plumbers right now.');
        }
        setPlumbers([]);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const loadMasters = useCallback(
    async (filters: { serviceArea: string; specialization: string; availableOnly: boolean }) => {
      setIsLoadingMasters(true);
      setMastersError(null);
      try {
        const response = await listMasterPlumbers({
          page: 1,
          limit: 24,
          serviceArea: filters.serviceArea,
          specialization: filters.specialization,
          isAvailable: filters.availableOnly ? true : undefined,
        });
        setMasterPlumbers(response.items);
      } catch (error) {
        setMastersError(
          error instanceof ApiRequestError ? error.message : 'Unable to fetch master plumbers.',
        );
        setMasterPlumbers([]);
      } finally {
        setIsLoadingMasters(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadPlumbers({ serviceArea: '', specialization: '', availableOnly: false });
  }, [loadPlumbers]);

  useEffect(() => {
    if (!isAuthLoading && user) {
      void loadMasters({ serviceArea: '', specialization: '', availableOnly: false });
    } else if (!isAuthLoading) {
      setMasterPlumbers([]);
      setMastersError(null);
    }
  }, [isAuthLoading, user, loadMasters]);

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const filters = { serviceArea, specialization, availableOnly };
    void loadPlumbers(filters);
    if (user) {
      void loadMasters(filters);
    }
  }

  function handleReset() {
    setServiceArea('');
    setSpecialization('');
    setAvailableOnly(false);
    const empty = { serviceArea: '', specialization: '', availableOnly: false };
    void loadPlumbers(empty);
    if (user) {
      void loadMasters(empty);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
          Service Specialists
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
          Professional Plumbers
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Browse verified plumbing professionals by specialization, service area, experience, hourly
          rate, and live availability.
        </p>

        <form onSubmit={handleFilterSubmit} className="mt-6 flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <MapPinIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={serviceArea}
              onChange={(event) => setServiceArea(event.target.value)}
              placeholder="Service area or neighborhood..."
              aria-label="Service area"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="relative flex-1">
            <WrenchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={specialization}
              onChange={(event) => setSpecialization(event.target.value)}
              placeholder="Specialization (e.g. leak repair, bathroom fitting)..."
              aria-label="Specialization"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(event) => setAvailableOnly(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Available only
          </label>

          <div className="flex gap-2">
            <Button type="submit">Filter</Button>
            <Button type="button" variant="outline" onClick={handleReset}>
              Reset
            </Button>
          </div>
        </form>
      </div>

      {/* Dedicated Master Plumbers section (visible ONLY to logged-in users) */}
      <section className="rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50/70 via-white to-slate-50 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="warning">
                <CheckBadgeIcon className="h-3.5 w-3.5" />
                Members Only
              </Badge>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              Master Plumbers
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Our top company specialists with profile photos, verified experience, and transparent
              service fees — exclusively visible to signed-in users.
            </p>
          </div>
        </div>

        <div className="mt-6">
          {isAuthLoading ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((index) => (
                <PlumberCardSkeleton key={index} />
              ))}
            </div>
          ) : !user ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-blue-200 bg-white/90 px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                <ShieldCheckIcon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Log in to view Master Plumbers
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-slate-600">
                Sign in or create a free customer account to unlock photos, service fees, and
                booking access for our senior Master Plumber team.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <ButtonLink href="/login?next=/plumbers" variant="primary" size="sm">
                  Log in
                </ButtonLink>
                <ButtonLink href="/signup" variant="outline" size="sm">
                  Create account
                </ButtonLink>
              </div>
            </div>
          ) : isLoadingMasters ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((index) => (
                <PlumberCardSkeleton key={index} />
              ))}
            </div>
          ) : mastersError ? (
            <ErrorState
              title="Unable to load Master Plumbers"
              message={mastersError}
              onRetry={() => void loadMasters({ serviceArea, specialization, availableOnly })}
            />
          ) : masterPlumbers.length === 0 ? (
            <EmptyState
              title="No Master Plumbers listed yet"
              description="Verified team members marked as Master Plumbers will appear here with their photo and service fee."
              icon={<CheckBadgeIcon className="h-6 w-6" />}
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {masterPlumbers.map((plumber) => (
                <PlumberCard
                  key={plumber.id}
                  plumber={plumber}
                  canBook={!user || user.role === 'customer'}
                  showReviews={user?.role === 'admin'}
                  onViewProfile={setSelectedPlumber}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Public Verified Plumbers directory */}
      <section>
        <div className="mb-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Verified Plumbers</h2>
          <p className="mt-1 text-sm text-slate-600">
            Browse all verified plumbing specialists available for general installation and repair.
          </p>
        </div>

        {isLoading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((index) => (
              <PlumberCardSkeleton key={index} />
            ))}
          </div>
        ) : errorMessage ? (
          <ErrorState
            title="Unable to load plumbers"
            message={errorMessage}
            onRetry={() => void loadPlumbers({ serviceArea, specialization, availableOnly })}
          />
        ) : plumbers.length === 0 ? (
          <EmptyState
            title="No plumbers listed yet"
            description="Verified plumbing profiles from the my_waterRule API will appear here once onboarding is enabled."
            icon={<WrenchIcon className="h-6 w-6" />}
            actionLabel="Reset filters"
            onAction={handleReset}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {plumbers.map((plumber) => (
              <PlumberCard
                key={plumber.id}
                plumber={plumber}
                canBook={!user || user.role === 'customer'}
                showReviews={user?.role === 'admin'}
                onViewProfile={setSelectedPlumber}
              />
            ))}
          </div>
        )}
      </section>

      <PlumberProfileModal
        plumber={selectedPlumber}
        isAuthenticated={Boolean(user)}
        userRole={user?.role ?? null}
        onClose={() => setSelectedPlumber(null)}
      />
    </div>
  );
}
