'use client';

import Link from 'next/link';

import { useAuth } from '@/components/auth/AuthProvider';
import { useCart } from '@/components/cart/CartProvider';
import { Button, ButtonLink } from '@/components/ui/Button';
import { PackageIcon } from '@/components/ui/Icons';
import { EmptyState } from '@/components/ui/StateFeedback';
import { formatCurrency } from '@/lib/format';

export default function CartPage() {
  const { user } = useAuth();
  const { items, totalItems, estimatedSubtotal, updateQuantity, removeItem, clearCart } = useCart();

  if (user?.role === 'admin') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          title="Cart is disabled for Admin"
          description="Admin accounts manage products, stock, and customer orders from the Admin Panel instead of purchasing items."
          icon={<PackageIcon className="h-6 w-6" />}
          actionLabel="Open Admin Panel"
          actionHref="/admin/dashboard"
        />
      </div>
    );
  }

  if (user?.role === 'plumber') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          title="Cart is for customer accounts"
          description="Use the Plumber Panel to manage your assigned service jobs and profile."
          icon={<PackageIcon className="h-6 w-6" />}
          actionLabel="Open Plumber Panel"
          actionHref="/plumber/dashboard"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Shopping Cart
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Your Cart</h1>
        </div>
        {items.length > 0 ? (
          <Button variant="ghost" size="sm" onClick={clearCart}>
            Clear cart
          </Button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="Your cart is empty"
            description="Explore our plumbing hardware catalog and add products to place an order."
            icon={<PackageIcon className="h-6 w-6" />}
            actionLabel="Browse products"
            actionHref="/products"
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {items.map((item) => (
              <div
                key={item.productId}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
              >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <PackageIcon className="h-7 w-7" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${encodeURIComponent(item.productId)}`}
                    className="font-semibold text-slate-900 hover:text-blue-700"
                  >
                    {item.productName}
                  </Link>
                  <p className="text-xs text-slate-500">{item.brand}</p>
                  <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">
                    {formatCurrency(item.unitPrice)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white">
                    <button
                      type="button"
                      aria-label={`Decrease quantity for ${item.productName}`}
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-xs font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity for ${item.productName}`}
                      disabled={item.quantity >= item.stockQuantity}
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:text-slate-300"
                    >
                      +
                    </button>
                  </div>

                  <p className="w-24 text-right text-sm font-bold tabular-nums text-slate-900">
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="text-xs font-medium text-rose-600 hover:text-rose-700"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="text-base font-semibold text-slate-900">Order Summary</h2>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Items ({totalItems})</span>
                <span className="tabular-nums font-medium text-slate-900">
                  {formatCurrency(estimatedSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Payment method</span>
                <span className="font-medium text-slate-900">Cash on Delivery</span>
              </div>
              <div className="border-t border-slate-200 pt-3">
                <div className="flex justify-between text-base font-bold text-slate-900">
                  <span>Estimated total</span>
                  <span className="tabular-nums">{formatCurrency(estimatedSubtotal)}</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Final prices and stock availability are verified securely on the server when you
                  place your order.
                </p>
              </div>
            </div>

            <ButtonLink href="/checkout" variant="primary" size="lg" className="mt-6 w-full">
              Proceed to Checkout
            </ButtonLink>
            <ButtonLink href="/products" variant="outline" size="sm" className="mt-2.5 w-full">
              Continue shopping
            </ButtonLink>
          </aside>
        </div>
      )}
    </div>
  );
}
