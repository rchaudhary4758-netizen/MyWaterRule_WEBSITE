'use client';

import type { PlumberDto } from '@my-water-rule/shared';
import { type FormEvent, useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AlertCircleIcon, UserIcon, WrenchIcon } from '@/components/ui/Icons';
import { IndiaPhoneInput } from '@/components/ui/IndiaPhoneInput';
import { EmptyState } from '@/components/ui/StateFeedback';
import { adminCreatePlumber, adminUpdatePlumber, listAdminPlumbers } from '@/lib/api/admin.api';
import { ApiRequestError } from '@/lib/api/client';
import { formatCurrency } from '@/lib/format';
import { formatIndianPhoneE164, getIndianPhoneValidationError } from '@/lib/phone';

function parseList(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function AdminPlumbersPage() {
  const [plumbers, setPlumbers] = useState<PlumberDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Create form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [password, setPassword] = useState('');
  const [secretPin, setSecretPin] = useState('');
  const [pinEditId, setPinEditId] = useState<string | null>(null);
  const [newPinValue, setNewPinValue] = useState('');
  const [rateEditId, setRateEditId] = useState<string | null>(null);
  const [newRateValue, setNewRateValue] = useState('');
  const [profileImageUrl, setProfileImageUrl] = useState('');
  const [experienceYears, setExperienceYears] = useState('3');
  const [hourlyRate, setHourlyRate] = useState('500');
  const [specializationsText, setSpecializationsText] = useState('leakRepair, pipeInstallation');
  const [serviceAreasText, setServiceAreasText] = useState('Mumbai');
  const [bio, setBio] = useState('');
  const [isVerified, setIsVerified] = useState(true);
  const [isMaster, setIsMaster] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadPlumbers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await listAdminPlumbers();
      setPlumbers(response.items);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Unable to load plumbers.',
      );
      setPlumbers([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlumbers();
  }, [loadPlumbers]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setActionMessage(null);

    const phoneError = getIndianPhoneValidationError(phoneDigits);
    if (phoneError) {
      setErrorMessage(phoneError);
      return;
    }

    if (!/^\d{4}$/.test(secretPin)) {
      setErrorMessage('Secret PIN must be exactly 4 digits.');
      return;
    }

    setIsSubmitting(true);

    try {
      const created = await adminCreatePlumber({
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: formatIndianPhoneE164(phoneDigits),
        password,
        secretPin,
        profileImageUrl: profileImageUrl.trim(),
        experienceYears: Number(experienceYears),
        hourlyRate: Number(hourlyRate),
        specializations: parseList(specializationsText),
        serviceAreas: parseList(serviceAreasText),
        bio: bio.trim(),
        isVerified,
        isMaster,
        isAvailable,
      });
      setPlumbers((prev) => [created, ...prev]);
      setActionMessage(`Added plumber "${created.fullName}" with secret PIN configured.`);
      setShowCreateForm(false);
      setFullName('');
      setEmail('');
      setPhoneDigits('');
      setPassword('');
      setSecretPin('');
      setProfileImageUrl('');
      setBio('');
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Failed to create plumber.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSaveResetPin(plumber: PlumberDto) {
    if (!/^\d{4}$/.test(newPinValue)) {
      setErrorMessage('New secret PIN must be exactly 4 digits.');
      return;
    }
    setBusyId(plumber.id);
    setErrorMessage(null);
    setActionMessage(null);
    try {
      await adminUpdatePlumber(plumber.id, { secretPin: newPinValue });
      setPinEditId(null);
      setNewPinValue('');
      setActionMessage(`Updated 4-digit secret PIN for "${plumber.fullName}".`);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Failed to update plumber PIN.',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveHourlyRate(plumber: PlumberDto) {
    const parsedRate = Number(newRateValue);
    if (!Number.isFinite(parsedRate) || parsedRate < 0) {
      setErrorMessage('Hourly rate must be a valid non-negative number.');
      return;
    }
    setBusyId(plumber.id);
    setErrorMessage(null);
    setActionMessage(null);
    try {
      const updated = await adminUpdatePlumber(plumber.id, { hourlyRate: parsedRate });
      setPlumbers((prev) => prev.map((item) => (item.id === plumber.id ? updated : item)));
      setRateEditId(null);
      setNewRateValue('');
      setActionMessage(
        `Updated hourly rate for "${updated.fullName}" to ${formatCurrency(updated.hourlyRate)}/hr.`,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Failed to update hourly rate.',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggle(
    plumber: PlumberDto,
    field: 'isVerified' | 'isMaster' | 'isAvailable',
  ) {
    setBusyId(plumber.id);
    setErrorMessage(null);
    setActionMessage(null);
    try {
      const updated = await adminUpdatePlumber(plumber.id, {
        [field]: !plumber[field],
      });
      setPlumbers((prev) => prev.map((item) => (item.id === plumber.id ? updated : item)));
      setActionMessage(`Updated "${updated.fullName}".`);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Failed to update plumber.',
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Plumbers Team</h1>
          <p className="mt-1 text-sm text-slate-600">
            Add company plumbers with photo &amp; customer-visible fee, verify profiles, promote
            Master Plumbers, and track availability.
          </p>
        </div>
        <Button onClick={() => setShowCreateForm((prev) => !prev)}>
          {showCreateForm ? 'Close form' : 'Add Plumber'}
        </Button>
      </div>

      {actionMessage ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {actionMessage}
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {showCreateForm ? (
        <form
          onSubmit={(event) => void handleCreate(event)}
          className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-2"
        >
          <h2 className="text-base font-semibold text-slate-900 sm:col-span-2">
            Add New Plumber Account &amp; Profile
          </h2>

          <div>
            <label htmlFor="p-name" className="block text-xs font-medium text-slate-700">
              Full name *
            </label>
            <input
              id="p-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-email" className="block text-xs font-medium text-slate-700">
              Email *
            </label>
            <input
              id="p-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-phone" className="block text-xs font-medium text-slate-700">
              Mobile number *
            </label>
            <IndiaPhoneInput id="p-phone" value={phoneDigits} onChange={setPhoneDigits} />
          </div>
          <div>
            <label htmlFor="p-pin" className="block text-xs font-medium text-slate-700">
              Secret 4-digit PIN (for /plumber/login) *
            </label>
            <input
              id="p-pin"
              type="password"
              inputMode="numeric"
              required
              maxLength={4}
              value={secretPin}
              onChange={(e) => setSecretPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="e.g., 4829"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm tracking-[0.25em] tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="p-pass" className="block text-xs font-medium text-slate-700">
              Backup account password (min 8 chars) *
            </label>
            <input
              id="p-pass"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="p-photo" className="block text-xs font-medium text-slate-700">
              Profile photo URL
            </label>
            <input
              id="p-photo"
              type="url"
              placeholder="https://example.com/employee.jpg"
              value={profileImageUrl}
              onChange={(e) => setProfileImageUrl(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-exp" className="block text-xs font-medium text-slate-700">
              Experience (years) *
            </label>
            <input
              id="p-exp"
              type="number"
              min="0"
              max="80"
              required
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-rate" className="block text-xs font-medium text-slate-700">
              Service fee / rate shown to customer (INR/hr) *
            </label>
            <input
              id="p-rate"
              type="number"
              min="0"
              required
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-specs" className="block text-xs font-medium text-slate-700">
              Specializations (comma-separated)
            </label>
            <input
              id="p-specs"
              value={specializationsText}
              onChange={(e) => setSpecializationsText(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-areas" className="block text-xs font-medium text-slate-700">
              Service areas (comma-separated)
            </label>
            <input
              id="p-areas"
              value={serviceAreasText}
              onChange={(e) => setServiceAreasText(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="p-bio" className="block text-xs font-medium text-slate-700">
              Short bio
            </label>
            <textarea
              id="p-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-5 sm:col-span-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => setIsVerified(e.target.checked)}
              />
              Verified
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isMaster}
                onChange={(e) => setIsMaster(e.target.checked)}
              />
              Master Plumber (members only)
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
              />
              Available now
            </label>
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setShowCreateForm(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Create Plumber'}
            </Button>
          </div>
        </form>
      ) : null}

      {isLoading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : plumbers.length === 0 ? (
        <EmptyState
          title="No plumbers added yet"
          description="Click Add Plumber to register your company specialists with photos, service fees, and Master Plumber access."
          icon={<WrenchIcon className="h-6 w-6" />}
          actionLabel="Add Plumber"
          onAction={() => setShowCreateForm(true)}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Plumber</th>
                  <th className="px-4 py-3.5">Areas</th>
                  <th className="px-4 py-3.5">Fee (Public)</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Quick Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {plumbers.map((plumber) => {
                  const isBusy = busyId === plumber.id;
                  return (
                    <tr key={plumber.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200">
                            {plumber.profileImageUrl ? (
                              <img
                                src={plumber.profileImageUrl}
                                alt={plumber.fullName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-400">
                                <UserIcon className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{plumber.fullName}</p>
                            <p className="text-xs text-slate-500">
                              {plumber.experienceYears} yrs exp
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {plumber.serviceAreas.join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3.5 font-semibold tabular-nums text-slate-900">
                        {formatCurrency(plumber.hourlyRate)}/hr
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge tone={plumber.isVerified ? 'blue' : 'neutral'}>
                            {plumber.isVerified ? 'Verified' : 'Unverified'}
                          </Badge>
                          {plumber.isMaster ? <Badge tone="warning">Master</Badge> : null}
                          <Badge tone={plumber.isAvailable ? 'success' : 'neutral'}>
                            {plumber.isAvailable ? 'Free' : 'Busy'}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggle(plumber, 'isVerified')}
                            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            {plumber.isVerified ? 'Unverify' : 'Verify'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggle(plumber, 'isMaster')}
                            className="rounded-md border border-amber-300 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                          >
                            {plumber.isMaster ? 'Remove Master' : 'Make Master'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggle(plumber, 'isAvailable')}
                            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            {plumber.isAvailable ? 'Set Busy' : 'Set Free'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setPinEditId(null);
                              setRateEditId((prev) => {
                                if (prev === plumber.id) {
                                  return null;
                                }
                                setNewRateValue(String(plumber.hourlyRate));
                                return plumber.id;
                              });
                            }}
                            className="rounded-md border border-emerald-300 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                          >
                            {rateEditId === plumber.id ? 'Close Rate' : 'Edit Rate'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setRateEditId(null);
                              setPinEditId((prev) => (prev === plumber.id ? null : plumber.id));
                              setNewPinValue('');
                            }}
                            className="rounded-md border border-brand-300 px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-50"
                          >
                            {pinEditId === plumber.id ? 'Close PIN' : 'Set PIN'}
                          </button>
                        </div>
                        {rateEditId === plumber.id ? (
                          <div className="mt-2 flex items-center justify-end gap-1.5">
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={newRateValue}
                              onChange={(e) => setNewRateValue(e.target.value)}
                              placeholder="INR/hr"
                              aria-label={`New hourly rate for ${plumber.fullName}`}
                              className="h-8 w-28 rounded-md border border-slate-300 px-2 text-xs tabular-nums"
                            />
                            <button
                              type="button"
                              disabled={isBusy || newRateValue.trim() === ''}
                              onClick={() => void handleSaveHourlyRate(plumber)}
                              className="h-8 rounded-md bg-emerald-600 px-2.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Save
                            </button>
                          </div>
                        ) : null}
                        {pinEditId === plumber.id ? (
                          <div className="mt-2 flex items-center justify-end gap-1.5">
                            <input
                              type="password"
                              inputMode="numeric"
                              maxLength={4}
                              value={newPinValue}
                              onChange={(e) =>
                                setNewPinValue(e.target.value.replace(/\D/g, '').slice(0, 4))
                              }
                              placeholder="4-digit PIN"
                              aria-label={`New 4-digit PIN for ${plumber.fullName}`}
                              className="h-8 w-28 rounded-md border border-slate-300 px-2 text-xs tracking-[0.2em] tabular-nums"
                            />
                            <button
                              type="button"
                              disabled={isBusy || newPinValue.length !== 4}
                              onClick={() => void handleSaveResetPin(plumber)}
                              className="h-8 rounded-md bg-brand-600 px-2.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                            >
                              Save
                            </button>
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
