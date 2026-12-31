'use client';

import type { ProductCategory, ProductDto } from '@my-water-rule/shared';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useCallback, useEffect, useState } from 'react';

import { ProductCard } from '@/components/products/ProductCard';
import { ProductCardSkeleton } from '@/components/products/ProductCardSkeleton';
import { Button } from '@/components/ui/Button';
import { SearchIcon } from '@/components/ui/Icons';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { ApiRequestError } from '@/lib/api/client';
import { listProducts } from '@/lib/api/products.api';
import { PRODUCT_CATEGORY_LIST } from '@/lib/categories';

export function ProductsCatalogClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const activeCategory = (searchParams.get('category') ?? '') as ProductCategory | '';
  const activeSearch = searchParams.get('search') ?? '';
  const activeBrand = searchParams.get('brand') ?? '';

  const [searchInput, setSearchInput] = useState(activeSearch);
  const [brandInput, setBrandInput] = useState(activeBrand);
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(activeSearch);
  }, [activeSearch]);

  useEffect(() => {
    setBrandInput(activeBrand);
  }, [activeBrand]);

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await listProducts({
        page: 1,
        limit: 24,
        category: activeCategory,
        search: activeSearch,
        brand: activeBrand,
      });
      setProducts(response.items);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Unable to fetch products right now.');
      }
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  }, [activeCategory, activeSearch, activeBrand]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function updateQuery(next: { category?: string; search?: string; brand?: string }) {
    const params = new URLSearchParams();
    const categoryValue = next.category !== undefined ? next.category : activeCategory;
    const searchValue = next.search !== undefined ? next.search : activeSearch;
    const brandValue = next.brand !== undefined ? next.brand : activeBrand;

    if (categoryValue) params.set('category', categoryValue);
    if (searchValue.trim()) params.set('search', searchValue.trim());
    if (brandValue.trim()) params.set('brand', brandValue.trim());

    const queryString = params.toString();
    router.push(queryString ? `/products?${queryString}` : '/products');
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateQuery({ search: searchInput, brand: brandInput });
  }

  function handleClearFilters() {
    setSearchInput('');
    setBrandInput('');
    router.push('/products');
  }

  const hasFilters = Boolean(activeCategory || activeSearch || activeBrand);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
          Hardware Catalog
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Plumbing Products</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Explore pipes, fittings, faucets, valves, heaters, and tools with transparent pricing and
          live stock availability.
        </p>

        {/* Search and brand filter */}
        <form onSubmit={handleSearchSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by product name or keyword..."
              aria-label="Search products"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <input
            type="text"
            value={brandInput}
            onChange={(event) => setBrandInput(event.target.value)}
            placeholder="Filter by brand..."
            aria-label="Filter by brand"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-52"
          />
          <div className="flex gap-2">
            <Button type="submit" size="md">
              Apply
            </Button>
            {hasFilters ? (
              <Button type="button" variant="outline" size="md" onClick={handleClearFilters}>
                Reset
              </Button>
            ) : null}
          </div>
        </form>

        {/* Category pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateQuery({ category: '' })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              !activeCategory
                ? 'bg-blue-600 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700'
            }`}
          >
            All Categories
          </button>
          {PRODUCT_CATEGORY_LIST.map((category) => {
            const isSelected = activeCategory === category.value;
            return (
              <button
                key={category.value}
                type="button"
                onClick={() => updateQuery({ category: category.value })}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700'
                }`}
              >
                {category.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        ) : errorMessage ? (
          <ErrorState
            title="Unable to load products"
            message={errorMessage}
            onRetry={() => void loadProducts()}
          />
        ) : products.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No products match your filters' : 'No products available yet'}
            description={
              hasFilters
                ? 'Try clearing your search or selecting a different hardware category.'
                : 'Products from the my_waterRule database will show up here once published through the API.'
            }
            actionLabel={hasFilters ? 'Clear filters' : undefined}
            onAction={hasFilters ? handleClearFilters : undefined}
          />
        ) : (
          <>
            <p className="mb-4 text-xs font-medium text-slate-500">
              Showing <span className="tabular-nums text-slate-900">{products.length}</span>{' '}
              {products.length === 1 ? 'product' : 'products'}
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
