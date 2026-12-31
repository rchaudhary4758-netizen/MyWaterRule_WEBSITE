'use client';

import type { PlumberDto } from '@my-water-rule/shared';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { useCart } from '@/components/cart/CartProvider';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { AlertCircleIcon, ShieldCheckIcon, WrenchIcon } from '@/components/ui/Icons';
import { EmptyState } from '@/components/ui/StateFeedback';
import { createBooking } from '@/lib/api/bookings.api';
import { ApiRequestError } from '@/lib/api/client';
import { createOrder } from '@/lib/api/orders.api';
import { listPlumbers } from '@/lib/api/plumbers.api';
import { formatCurrency, formatLabel } from '@/lib/format';

const INSTALL_SERVICE_TYPES = [
  'pipeInstallation',
  'bathroomFitting',
  'waterHeaterService',
  'faucetRepair',
  'leakRepair',
  'other',
] as const;

export default function CheckoutPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { items, estimatedSubtotal, clearCart } = useCart();

  const [recipientName, setRecipientName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [streetLine1, setStreetLine1] = useState('');
  const [streetLine2, setStreetLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('IN');

  // Optional separate installation booking linked by `checkoutGroupId`
  const [requestInstallation, setRequestInstallation] = useState(false);
  const [plumbers, setPlumbers] = useState<PlumberDto[]>([]);
  const [selectedPlumberId, setSelectedPlumberId] = useState('');
  const [serviceType, setServiceType] = useState<string>('pipeInstallation');
  const [installDescription, setInstallDescription] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [partialSuccess, setPartialSuccess] = useState<{
    orderId: string;
    groupId: string;
    reason: string;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setRecipientName((prev) => prev || user.fullName);
      setPhoneNumber((prev) => prev || user.phoneNumber);
    }
  }, [user]);

  useEffect(() => {
    if (!requestInstallation) {
      return;
    }
    void listPlumbers({ page: 1, limit: 50, isAvailable: true })
      .then((res) => setPlumbers(res.items.filter((plumber) => plumber.isVerified)))
      .catch(() => setPlumbers([]));
  }, [requestInstallation]);

  if (isAuthLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          title="Sign in required for checkout"
          description="Please log in or create a customer account before placing your order."
          icon={<ShieldCheckIcon className="h-6 w-6" />}
          actionLabel="Log in to continue"
          actionHref="/login?next=/checkout"
        />
      </div>
    );
  }

  if (partialSuccess) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
          <h1 className="text-lg font-bold text-slate-900">
            Order placed, installation booking needs retry
          </h1>
          <p className="mt-2 text-sm text-slate-700">
            Your order{' '}
            <span className="font-mono font-semibold">
              #{partialSuccess.orderId.slice(-8).toUpperCase()}
            </span>{' '}
            is confirmed (group <span className="font-mono">{partialSuccess.groupId}</span>), but
            the separate booking could not be created: {partialSuccess.reason}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <ButtonLink href="/orders" variant="outline">
              View order
            </ButtonLink>
            <ButtonLink href="/bookings" variant="primary">
              Schedule plumber
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          title="No items to check out"
          description="Add plumbing hardware products to your cart before proceeding to checkout."
          actionLabel="Browse products"
          actionHref="/products"
        />
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (requestInstallation) {
      const parsedDate = new Date(scheduledAt);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
        setErrorMessage('Please pick a valid future date and time for plumber installation.');
        return;
      }
      if (installDescription.trim().length < 5) {
        setErrorMessage('Please enter a short installation description (at least 5 characters).');
        return;
      }
    }

    const address = {
      recipientName: recipientName.trim(),
      phoneNumber: phoneNumber.trim(),
      streetLine1: streetLine1.trim(),
      streetLine2: streetLine2.trim(),
      city: city.trim(),
      state: state.trim(),
      postalCode: postalCode.trim(),
      country: country.trim(),
    };

    const shouldBookInstallation = requestInstallation && user?.role !== 'plumber';
    const checkoutGroupId = shouldBookInstallation ? `chk_${crypto.randomUUID()}` : undefined;

    setIsSubmitting(true);
    try {
      // Create order document first; prices/totals are calculated purely on the backend.
      const order = await createOrder({
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        shippingAddress: address,
        paymentMethod: 'cashOnDelivery',
        checkoutGroupId,
      });

      if (shouldBookInstallation && checkoutGroupId) {
        try {
          // Separate booking document linked via shared `checkoutGroupId`.
          await createBooking({
            plumberId: selectedPlumberId || undefined,
            serviceType,
            description: installDescription.trim(),
            scheduledAt: new Date(scheduledAt).toISOString(),
            serviceAddress: address,
            checkoutGroupId,
          });
        } catch (bookingError) {
          clearCart();
          setPartialSuccess({
            orderId: order.id,
            groupId: checkoutGroupId,
            reason:
              bookingError instanceof ApiRequestError
                ? bookingError.message
                : 'Booking creation failed.',
          });
          return;
        }
      }

      clearCart();
      router.push(`/orders?placed=${encodeURIComponent(order.id)}`);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError
          ? error.message
          : 'Unable to place your order right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isAuthLoading && user?.role === 'admin') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          title="Checkout is disabled for Admin"
          description="Admin accounts cannot place orders or book plumbers from the storefront. Manage everything from your Admin Panel."
          icon={<ShieldCheckIcon className="h-6 w-6" />}
          actionLabel="Open Admin Panel"
          actionHref="/admin/dashboard"
        />
      </div>
    );
  }

  if (!isAuthLoading && user?.role === 'plumber') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          title="Checkout is for customer accounts"
          description="Manage your assigned jobs and profile from the Plumber Workspace."
          icon={<WrenchIcon className="h-6 w-6" />}
          actionLabel="Open Plumber Panel"
          actionHref="/plumber/dashboard"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Checkout</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Complete Order</h1>
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="mt-8 grid gap-8 lg:grid-cols-3"
      >
        <div className="space-y-6 lg:col-span-2">
          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Shipping Address</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="recipient-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Recipient name *
                </label>
                <input
                  id="recipient-name"
                  type="text"
                  required
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label htmlFor="phone-number" className="block text-sm font-medium text-slate-700">
                  Phone number *
                </label>
                <input
                  id="phone-number"
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  placeholder="+919876543210"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="street-1" className="block text-sm font-medium text-slate-700">
                  Street address *
                </label>
                <input
                  id="street-1"
                  type="text"
                  required
                  value={streetLine1}
                  onChange={(event) => setStreetLine1(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="street-2" className="block text-sm font-medium text-slate-700">
                  Apartment, suite, landmark (optional)
                </label>
                <input
                  id="street-2"
                  type="text"
                  value={streetLine2}
                  onChange={(event) => setStreetLine2(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label htmlFor="city" className="block text-sm font-medium text-slate-700">
                  City *
                </label>
                <input
                  id="city"
                  type="text"
                  required
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label htmlFor="state" className="block text-sm font-medium text-slate-700">
                  State *
                </label>
                <input
                  id="state"
                  type="text"
                  required
                  value={state}
                  onChange={(event) => setState(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label htmlFor="postal-code" className="block text-sm font-medium text-slate-700">
                  Postal code *
                </label>
                <input
                  id="postal-code"
                  type="text"
                  required
                  value={postalCode}
                  onChange={(event) => setPostalCode(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label htmlFor="country" className="block text-sm font-medium text-slate-700">
                  Country *
                </label>
                <input
                  id="country"
                  type="text"
                  required
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          </section>

          {/* Optional installation booking linked by checkoutGroupId (hidden for plumber accounts) */}
          {user?.role !== 'plumber' ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <WrenchIcon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Request plumber for installation (optional)
                  </p>
                  <p className="text-xs text-slate-500">
                    Creates a separate booking record linked to this order via checkout group ID.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={requestInstallation}
                onChange={(event) => setRequestInstallation(event.target.checked)}
                className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
            </label>

            {requestInstallation ? (
              <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="install-plumber"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Choose plumber (or request admin assignment)
                  </label>
                  <select
                    id="install-plumber"
                    value={selectedPlumberId}
                    onChange={(event) => setSelectedPlumberId(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">Request admin assignment</option>
                    {plumbers.map((plumber) => (
                      <option key={plumber.id} value={plumber.id}>
                        {plumber.fullName} — {formatCurrency(plumber.hourlyRate)}/hr
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="install-service"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Installation service type
                  </label>
                  <select
                    id="install-service"
                    value={serviceType}
                    onChange={(event) => setServiceType(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    {INSTALL_SERVICE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {formatLabel(type)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="install-date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Preferred date &amp; time *
                  </label>
                  <input
                    id="install-date"
                    type="datetime-local"
                    required={requestInstallation}
                    value={scheduledAt}
                    onChange={(event) => setScheduledAt(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="install-desc"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Installation details *
                  </label>
                  <textarea
                    id="install-desc"
                    rows={2}
                    required={requestInstallation}
                    value={installDescription}
                    onChange={(event) => setInstallDescription(event.target.value)}
                    placeholder="e.g. Install purchased brass valve and check pipe joints..."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            ) : null}
          </section>
          ) : null}

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Payment Method</h2>
            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cashOnDelivery"
                    checked
                    readOnly
                    className="h-4 w-4 text-blue-600"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Cash on Delivery (COD)</p>
                    <p className="text-xs text-slate-600">Pay when your hardware order arrives.</p>
                  </div>
                </div>
                <Badge tone="success">Available</Badge>
              </label>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 opacity-60">
                <div className="flex items-center gap-3">
                  <input type="radio" disabled className="h-4 w-4" />
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      Online Payment (UPI / Card)
                    </p>
                    <p className="text-xs text-slate-500">
                      Requires verified payment provider integration (Phase 2).
                    </p>
                  </div>
                </div>
                <Badge tone="neutral">Coming soon</Badge>
              </div>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="text-base font-semibold text-slate-900">Order Items</h2>
          <ul className="mt-4 divide-y divide-slate-200 text-sm">
            {items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{item.productName}</p>
                  <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                </div>
                <span className="shrink-0 font-medium tabular-nums text-slate-900">
                  {formatCurrency(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-slate-200 pt-4">
            <div className="flex justify-between text-base font-bold text-slate-900">
              <span>Estimated total</span>
              <span className="tabular-nums">{formatCurrency(estimatedSubtotal)}</span>
            </div>
            {requestInstallation ? (
              <p className="mt-2 text-xs text-blue-700">
                + Separate plumber installation booking will be linked automatically.
              </p>
            ) : null}
            <p className="mt-1.5 text-xs text-slate-500">
              The server validates live stock and computes the final total before confirming your
              order.
            </p>
          </div>

          <Button type="submit" size="lg" disabled={isSubmitting} className="mt-6 w-full">
            {isSubmitting
              ? 'Submitting...'
              : requestInstallation
                ? 'Place Order & Book Plumber'
                : 'Place Order (COD)'}
          </Button>
          <ButtonLink href="/cart" variant="outline" size="sm" className="mt-2.5 w-full">
            Back to cart
          </ButtonLink>
        </aside>
      </form>
    </div>
  );
}
