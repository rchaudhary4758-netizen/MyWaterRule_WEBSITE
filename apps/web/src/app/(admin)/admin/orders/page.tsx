'use client';

import type { OrderSummaryDto } from '@my-water-rule/shared';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { PackageIcon } from '@/components/ui/Icons';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { listAdminOrders } from '@/lib/api/admin.api';
import { ApiRequestError } from '@/lib/api/client';
import { formatCurrency, formatLabel } from '@/lib/format';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderSummaryDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await listAdminOrders();
      setOrders(response.items);
    } catch (error) {
      setErrorMessage(error instanceof ApiRequestError ? error.message : 'Unable to load orders.');
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Orders</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review customer hardware orders and payment statuses.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          {[1, 2, 3].map((index) => (
            <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : errorMessage ? (
        <ErrorState
          title="Unable to load orders"
          message={errorMessage}
          onRetry={() => void loadOrders()}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders placed yet"
          description="Customer orders will appear here once shoppers complete checkout."
          icon={<PackageIcon className="h-6 w-6" />}
          actionLabel="View products"
          actionHref="/admin/products"
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Order ID</th>
                  <th className="px-4 py-3.5">Items</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                      #{order.id.slice(-8).toUpperCase()}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-slate-700">{order.itemCount}</td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-slate-900">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={order.paymentStatus === 'paid' ? 'success' : 'neutral'}>
                        {formatLabel(order.paymentStatus)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={order.orderStatus === 'cancelled' ? 'danger' : 'blue'}>
                        {formatLabel(order.orderStatus)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/admin/orders/${encodeURIComponent(order.id)}`}
                        className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        View details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
