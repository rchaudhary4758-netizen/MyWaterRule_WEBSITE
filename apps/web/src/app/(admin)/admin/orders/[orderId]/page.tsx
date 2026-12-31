'use client';

import type { OrderDetailDto, OrderStatus, PaymentStatus } from '@my-water-rule/shared';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { ApiRequestError } from '@/lib/api/client';
import { getOrderById, updateOrderStatus } from '@/lib/api/orders.api';
import { formatCurrency, formatLabel } from '@/lib/format';

const ALLOWED_NEXT_ORDER_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export default function AdminOrderDetailPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = params?.orderId ?? '';

  const [order, setOrder] = useState<OrderDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!orderId) {
      return;
    }

    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);
    try {
      const data = await getOrderById(orderId);
      setOrder(data);
    } catch (error) {
      if (error instanceof ApiRequestError && error.statusCode === 404) {
        setNotFound(true);
      } else {
        setErrorMessage(error instanceof ApiRequestError ? error.message : 'Unable to load order.');
      }
      setOrder(null);
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  async function handleUpdate(payload: {
    orderStatus?: OrderStatus;
    paymentStatus?: PaymentStatus;
  }) {
    if (!order) {
      return;
    }

    setIsUpdating(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const updated = await updateOrderStatus(order.id, payload);
      setOrder(updated);
      setStatusMessage('Order updated successfully.');
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Failed to update order status.',
      );
    } finally {
      setIsUpdating(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
        <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-32 animate-pulse rounded bg-slate-100" />
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title="Order not found"
        description="The requested order could not be found."
        actionLabel="Back to orders"
        actionHref="/admin/orders"
      />
    );
  }

  if (errorMessage && !order) {
    return <ErrorState message={errorMessage} onRetry={() => void loadOrder()} />;
  }

  if (!order) {
    return null;
  }

  const nextStatuses = ALLOWED_NEXT_ORDER_STATUSES[order.orderStatus] ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-slate-500">
            Order #{order.id.slice(-8).toUpperCase()}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Order Details</h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={order.paymentStatus === 'paid' ? 'success' : 'neutral'}>
            {formatLabel(order.paymentMethod)} · {formatLabel(order.paymentStatus)}
          </Badge>
          <Badge
            tone={
              order.orderStatus === 'cancelled'
                ? 'danger'
                : order.orderStatus === 'delivered'
                  ? 'success'
                  : 'blue'
            }
          >
            {formatLabel(order.orderStatus)}
          </Badge>
        </div>
      </div>

      {statusMessage ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {statusMessage}
        </div>
      ) : null}

      {errorMessage ? <ErrorState message={errorMessage} /> : null}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Shipping Address
          </h2>
          <p className="mt-2 font-semibold text-slate-900">{order.shippingAddress.recipientName}</p>
          <p className="text-sm text-slate-600">
            {order.shippingAddress.streetLine1}
            {order.shippingAddress.streetLine2 ? `, ${order.shippingAddress.streetLine2}` : ''}
          </p>
          <p className="text-sm text-slate-600">
            {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
            {order.shippingAddress.postalCode}, {order.shippingAddress.country}
          </p>
          <p className="mt-1 text-xs text-slate-500">{order.shippingAddress.phoneNumber}</p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Status Actions
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {nextStatuses.length > 0 ? (
              nextStatuses.map((status) => (
                <Button
                  key={status}
                  size="sm"
                  variant={status === 'cancelled' ? 'outline' : 'primary'}
                  disabled={isUpdating}
                  onClick={() => void handleUpdate({ orderStatus: status })}
                >
                  Mark {formatLabel(status)}
                </Button>
              ))
            ) : (
              <p className="text-sm text-slate-500">No further order transitions available.</p>
            )}
          </div>

          {order.paymentMethod === 'cashOnDelivery' &&
          order.paymentStatus === 'pending' &&
          order.orderStatus === 'delivered' ? (
            <div className="mt-4 border-t border-slate-100 pt-4">
              <Button
                size="sm"
                disabled={isUpdating}
                onClick={() => void handleUpdate({ paymentStatus: 'paid' })}
              >
                Mark COD Payment Collected
              </Button>
            </div>
          ) : null}
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Purchased Items (Snapshot)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3">Product</th>
                <th className="px-6 py-3">Unit Price</th>
                <th className="px-6 py-3">Quantity</th>
                <th className="px-6 py-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <tr key={item.productId}>
                  <td className="px-6 py-3.5 font-medium text-slate-900">{item.productName}</td>
                  <td className="px-6 py-3.5 tabular-nums text-slate-700">
                    {formatCurrency(item.unitPrice)}
                  </td>
                  <td className="px-6 py-3.5 tabular-nums text-slate-700">{item.quantity}</td>
                  <td className="px-6 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                    {formatCurrency(item.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50">
              <tr>
                <td
                  colSpan={3}
                  className="px-6 py-4 text-right text-sm font-semibold text-slate-700"
                >
                  Total (Backend Calculated)
                </td>
                <td className="px-6 py-4 text-right text-lg font-bold tabular-nums text-slate-900">
                  {formatCurrency(order.totalAmount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <ButtonLink href="/admin/orders" variant="outline" size="sm">
        Back to orders
      </ButtonLink>
    </div>
  );
}
