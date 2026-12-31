'use client';

import type { ProductDto } from '@my-water-rule/shared';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { ProductCard } from '@/components/products/ProductCard';
import { ProductCardSkeleton } from '@/components/products/ProductCardSkeleton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PackageIcon } from '@/components/ui/Icons';
import { RatingStars } from '@/components/ui/RatingStars';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { updateProduct } from '@/lib/api/admin.api';
import { ApiRequestError } from '@/lib/api/client';
import { listProducts } from '@/lib/api/products.api';
import { getCategoryLabel } from '@/lib/categories';
import { formatCurrency, getStockMeta } from '@/lib/format';

export function FeaturedProductsSection() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [products, setProducts] = useState<ProductDto[]>([]);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adminNotice, setAdminNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadFeatured = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await listProducts({ page: 1, limit: isAdmin ? 8 : 4 });
      setProducts(response.items);
      const nextDrafts: Record<string, string> = {};
      for (const item of response.items) {
        nextDrafts[item.id] = String(item.stockQuantity);
      }
      setStockDrafts(nextDrafts);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Unable to load featured products right now.');
      }
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadFeatured();
  }, [loadFeatured]);

  async function handleQuickStockSave(product: ProductDto, nextQty: number) {
    if (!Number.isInteger(nextQty) || nextQty < 0) {
      setErrorMessage('Stock quantity must be a whole number (0 or higher).');
      return;
    }

    setBusyId(product.id);
    setAdminNotice(null);
    setErrorMessage(null);
    try {
      const updated = await updateProduct(product.id, { stockQuantity: nextQty });
      setProducts((prev) => prev.map((item) => (item.id === product.id ? updated : item)));
      setStockDrafts((prev) => ({ ...prev, [product.id]: String(updated.stockQuantity) }));
      setAdminNotice(`Updated "${updated.productName}" stock to ${updated.stockQuantity} units.`);
    } catch (error) {
      setErrorMessage(error instanceof ApiRequestError ? error.message : 'Failed to update stock.');
    } finally {
      setBusyId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (errorMessage && products.length === 0) {
    return (
      <ErrorState
        title="Featured products are temporarily unavailable"
        message={errorMessage}
        onRetry={() => void loadFeatured()}
      />
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        title="No featured products published yet"
        description="Once products are added to the my_waterRule catalog API, they will appear here automatically."
        actionLabel={isAdmin ? 'Add Product' : 'Browse products catalog'}
        actionHref={isAdmin ? '/admin/products/new' : '/products'}
      />
    );
  }

  if (isAdmin) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200 bg-brand-50/70 px-4 py-2.5 text-xs text-brand-900">
          <span>
            <strong>Admin Quick-Stock Mode:</strong> Stock &amp; reviews are visible only to you.
            Adjust inventory inline below or open{' '}
            <Link href="/admin/products" className="font-semibold underline">
              Products Panel
            </Link>
            .
          </span>
        </div>

        {adminNotice ? (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
          >
            {adminNotice}
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => {
            const stockMeta = getStockMeta(product.stockQuantity);
            const isBusy = busyId === product.id;
            return (
              <div
                key={product.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <Link
                  href={`/products/${encodeURIComponent(product.id)}`}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100"
                >
                  {product.images[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.productName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <PackageIcon className="h-10 w-10" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3">
                    <Badge tone="blue" className="bg-white/95 backdrop-blur-sm">
                      {getCategoryLabel(product.category)}
                    </Badge>
                  </div>
                </Link>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-xs font-medium text-slate-500">{product.brand}</p>
                  <Link
                    href={`/products/${encodeURIComponent(product.id)}`}
                    className="mt-0.5 line-clamp-2 text-sm font-semibold text-slate-900 hover:text-blue-700"
                  >
                    {product.productName}
                  </Link>

                  <div className="mt-2">
                    <RatingStars
                      rating={product.averageRating}
                      totalReviews={product.totalReviews}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-base font-bold tabular-nums text-slate-900">
                      {formatCurrency(product.price)}
                    </span>
                    <Badge tone={stockMeta.tone}>Stock: {product.stockQuantity}</Badge>
                  </div>

                  <div className="mt-auto space-y-2 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        aria-label={`Stock for ${product.productName}`}
                        value={stockDrafts[product.id] ?? String(product.stockQuantity)}
                        onChange={(e) =>
                          setStockDrafts((prev) => ({ ...prev, [product.id]: e.target.value }))
                        }
                        className="h-8 w-full rounded-md border border-slate-300 px-2 text-xs font-semibold tabular-nums"
                      />
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={isBusy}
                        onClick={() =>
                          void handleQuickStockSave(product, Number(stockDrafts[product.id]))
                        }
                        className="h-8 shrink-0 px-2.5 text-xs"
                      >
                        Save
                      </Button>
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleQuickStockSave(product, product.stockQuantity + 5)
                        }
                        className="flex-1 rounded-md border border-slate-200 bg-slate-50 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        +5
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleQuickStockSave(product, product.stockQuantity + 10)
                        }
                        className="flex-1 rounded-md border border-slate-200 bg-slate-50 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        +10
                      </button>
                      <Link
                        href={`/admin/products/${encodeURIComponent(product.id)}/edit`}
                        className="flex-1 rounded-md border border-blue-200 bg-blue-50 py-1 text-center text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        Edit
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
