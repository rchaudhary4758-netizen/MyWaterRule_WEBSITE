'use client';

import type { ProductCategory, ProductDto } from '@my-water-rule/shared';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { PackageIcon, SearchIcon } from '@/components/ui/Icons';
import { RatingStars } from '@/components/ui/RatingStars';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { deleteProduct, listAdminProducts, updateProduct } from '@/lib/api/admin.api';
import { ApiRequestError } from '@/lib/api/client';
import { PRODUCT_CATEGORY_LIST, getCategoryLabel } from '@/lib/categories';
import { formatCurrency, getStockMeta } from '@/lib/format';

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProductCategory | ''>('');
  const [statusFilter, setStatusFilter] = useState<'' | 'true' | 'false'>('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});

  const loadProducts = useCallback(
    async (filters: {
      search: string;
      category: ProductCategory | '';
      isActive: '' | 'true' | 'false';
    }) => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const response = await listAdminProducts({
          page: 1,
          limit: 50,
          search: filters.search,
          category: filters.category,
          isActive: filters.isActive,
        });
        setProducts(response.items);
        const drafts: Record<string, string> = {};
        for (const item of response.items) {
          drafts[item.id] = String(item.stockQuantity);
        }
        setStockDrafts(drafts);
      } catch (error) {
        if (error instanceof ApiRequestError) {
          setErrorMessage(error.message);
        } else {
          setErrorMessage('Unable to fetch products.');
        }
        setProducts([]);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadProducts({ search: '', category: '', isActive: '' });
  }, [loadProducts]);

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadProducts({ search, category, isActive: statusFilter });
  }

  function handleResetFilters() {
    setSearch('');
    setCategory('');
    setStatusFilter('');
    void loadProducts({ search: '', category: '', isActive: '' });
  }

  async function handleStockUpdate(product: ProductDto) {
    const rawValue = stockDrafts[product.id];
    const nextStock = Number(rawValue);
    if (!Number.isInteger(nextStock) || nextStock < 0) {
      setErrorMessage('Stock quantity must be a whole number (0 or greater).');
      return;
    }

    setBusyProductId(product.id);
    setActionMessage(null);
    setErrorMessage(null);
    try {
      const updated = await updateProduct(product.id, { stockQuantity: nextStock });
      setProducts((prev) => prev.map((item) => (item.id === product.id ? updated : item)));
      setActionMessage(
        `Updated inventory for "${updated.productName}" to ${updated.stockQuantity}.`,
      );
    } catch (error) {
      setErrorMessage(error instanceof ApiRequestError ? error.message : 'Failed to update stock.');
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleToggleActive(product: ProductDto) {
    setBusyProductId(product.id);
    setActionMessage(null);
    setErrorMessage(null);
    try {
      const updated = await updateProduct(product.id, { isActive: !product.isActive });
      setProducts((prev) => prev.map((item) => (item.id === product.id ? updated : item)));
      setActionMessage(
        `"${updated.productName}" is now ${updated.isActive ? 'active' : 'inactive'}.`,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Failed to update product status.',
      );
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleDelete(product: ProductDto) {
    const confirmed = window.confirm(`Delete "${product.productName}" permanently?`);
    if (!confirmed) {
      return;
    }

    setBusyProductId(product.id);
    setActionMessage(null);
    setErrorMessage(null);
    try {
      await deleteProduct(product.id);
      setProducts((prev) => prev.filter((item) => item.id !== product.id));
      setActionMessage(`Deleted "${product.productName}".`);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Failed to delete product.',
      );
    } finally {
      setBusyProductId(null);
    }
  }

  const hasFilters = Boolean(search || category || statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Products</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage catalog listings, stock inventory, and storefront visibility.
          </p>
        </div>
        <ButtonLink href="/admin/products/new" variant="primary">
          Add Product
        </ButtonLink>
      </div>

      {/* Filters */}
      <form
        onSubmit={handleFilterSubmit}
        className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row"
      >
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by product name or brand..."
            aria-label="Search products"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <select
          value={category}
          onChange={(event) => setCategory(event.target.value as ProductCategory | '')}
          aria-label="Filter by category"
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="">All categories</option>
          {PRODUCT_CATEGORY_LIST.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
          <option value="accessories">Accessories</option>
          <option value="other">Other</option>
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as '' | 'true' | 'false')}
          aria-label="Filter by status"
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>

        <div className="flex gap-2">
          <Button type="submit">Apply</Button>
          {hasFilters ? (
            <Button type="button" variant="outline" onClick={handleResetFilters}>
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      {actionMessage ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {actionMessage}
        </div>
      ) : null}

      {errorMessage ? (
        <ErrorState
          title="Product action failed"
          message={errorMessage}
          onRetry={() => void loadProducts({ search, category, isActive: statusFilter })}
        />
      ) : null}

      {isLoading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          {[1, 2, 3, 4].map((index) => (
            <div key={index} className="h-14 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No matching products' : 'Your product catalog is empty'}
          description={
            hasFilters
              ? 'No products matched your current search or filter criteria.'
              : 'Get started by adding your first plumbing hardware product with pricing, stock quantity, and images.'
          }
          icon={<PackageIcon className="h-6 w-6" />}
          actionLabel={hasFilters ? 'Clear filters' : 'Add Product'}
          actionHref={hasFilters ? undefined : '/admin/products/new'}
          onAction={hasFilters ? handleResetFilters : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Product</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Reviews</th>
                  <th className="px-4 py-3.5">Inventory</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {products.map((product) => {
                  const isBusy = busyProductId === product.id;
                  const stockMeta = getStockMeta(product.stockQuantity);
                  return (
                    <tr key={product.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200">
                            {product.images[0] ? (
                              <img
                                src={product.images[0]}
                                alt={product.productName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-400">
                                <PackageIcon className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">
                              {product.productName}
                            </p>
                            <p className="text-xs text-slate-500">{product.brand}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge tone="blue">{getCategoryLabel(product.category)}</Badge>
                      </td>

                      <td className="px-4 py-3.5 font-semibold tabular-nums text-slate-900">
                        {formatCurrency(product.price)}
                      </td>

                      <td className="px-4 py-3.5">
                        <RatingStars
                          rating={product.averageRating}
                          totalReviews={product.totalReviews}
                        />
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            aria-label={`Stock quantity for ${product.productName}`}
                            value={stockDrafts[product.id] ?? String(product.stockQuantity)}
                            onChange={(event) =>
                              setStockDrafts((prev) => ({
                                ...prev,
                                [product.id]: event.target.value,
                              }))
                            }
                            className="h-8 w-20 rounded-md border border-slate-300 px-2 text-xs tabular-nums focus:border-blue-500 focus:outline-none"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => void handleStockUpdate(product)}
                            className="h-8 px-2.5 text-xs"
                          >
                            Save
                          </Button>
                          <Badge tone={stockMeta.tone} className="hidden xl:inline-flex">
                            {stockMeta.label}
                          </Badge>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge tone={product.isActive ? 'success' : 'neutral'}>
                          {product.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/products/${encodeURIComponent(product.id)}/edit`}
                            className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleActive(product)}
                            className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            {product.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(product)}
                            className="rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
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
