'use client';

import type { ProductDto } from '@my-water-rule/shared';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { useCart } from '@/components/cart/CartProvider';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { PackageIcon, ShieldCheckIcon, TruckIcon } from '@/components/ui/Icons';
import { RatingStars } from '@/components/ui/RatingStars';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { updateProduct } from '@/lib/api/admin.api';
import { ApiRequestError } from '@/lib/api/client';
import { getProductById } from '@/lib/api/products.api';
import { getCategoryLabel } from '@/lib/categories';
import { formatCurrency, getStockMeta } from '@/lib/format';

export default function ProductDetailPage() {
  const params = useParams<{ productId: string }>();
  const router = useRouter();
  const productId = params?.productId ?? '';
  const { user } = useAuth();
  const { addItem } = useCart();

  const isAdmin = user?.role === 'admin';
  const isPlumber = user?.role === 'plumber';

  const [product, setProduct] = useState<ProductDto | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [stockDraft, setStockDraft] = useState('0');
  const [isUpdatingStock, setIsUpdatingStock] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadProduct = useCallback(async () => {
    if (!productId) {
      return;
    }

    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);
    try {
      const data = await getProductById(productId);
      setProduct(data);
      setStockDraft(String(data.stockQuantity));
      setSelectedImageIndex(0);
    } catch (error) {
      if (error instanceof ApiRequestError && error.statusCode === 404) {
        setNotFound(true);
      } else if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Unable to load product details right now.');
      }
      setProduct(null);
    } finally {
      setIsLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  async function handleAdminSaveStock(nextQuantity: number) {
    if (!product || !Number.isInteger(nextQuantity) || nextQuantity < 0) {
      setErrorMessage('Stock quantity must be a whole number (0 or higher).');
      return;
    }

    setIsUpdatingStock(true);
    setErrorMessage(null);
    setNotice(null);
    try {
      const updated = await updateProduct(product.id, { stockQuantity: nextQuantity });
      setProduct(updated);
      setStockDraft(String(updated.stockQuantity));
      setNotice(`Stock updated to ${updated.stockQuantity} units.`);
    } catch (error) {
      setErrorMessage(error instanceof ApiRequestError ? error.message : 'Failed to update stock.');
    } finally {
      setIsUpdatingStock(false);
    }
  }

  function handleAddToCart() {
    if (!product || product.stockQuantity <= 0) {
      return;
    }
    addItem(
      {
        productId: product.id,
        productName: product.productName,
        brand: product.brand,
        unitPrice: product.price,
        imageUrl: product.images[0],
        stockQuantity: product.stockQuantity,
      },
      quantity,
    );
    setNotice(`Added ${quantity} × "${product.productName}" to your cart.`);
  }

  function handleBuyNow() {
    if (!product || product.stockQuantity <= 0) {
      return;
    }
    addItem(
      {
        productId: product.id,
        productName: product.productName,
        brand: product.brand,
        unitPrice: product.price,
        imageUrl: product.images[0],
        stockQuantity: product.stockQuantity,
      },
      quantity,
    );
    router.push(user ? '/checkout' : '/login?next=/checkout');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-blue-600">
          Home
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-blue-600">
          Products
        </Link>
        <span>/</span>
        <span className="truncate text-slate-800">{product?.productName ?? 'Details'}</span>
      </nav>

      {isLoading ? (
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-square animate-pulse rounded-2xl bg-slate-200" />
          <div className="space-y-4">
            <div className="h-5 w-24 animate-pulse rounded-full bg-slate-200" />
            <div className="h-9 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
            <div className="h-8 w-40 animate-pulse rounded bg-slate-200" />
            <div className="h-28 w-full animate-pulse rounded bg-slate-200" />
            <div className="h-12 w-full animate-pulse rounded-lg bg-slate-200" />
          </div>
        </div>
      ) : notFound ? (
        <EmptyState
          title="Product not found"
          description="The requested product could not be found in the catalog."
          actionLabel="Back to products"
          actionHref="/products"
        />
      ) : errorMessage && !product ? (
        <ErrorState
          title="Unable to load product details"
          message={errorMessage}
          onRetry={() => void loadProduct()}
        />
      ) : product ? (
        <div className="grid gap-10 lg:grid-cols-2">
          {/* Product image gallery */}
          <div className="space-y-3">
            <div className="aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              {product.images[selectedImageIndex] ? (
                <img
                  src={product.images[selectedImageIndex]}
                  alt={product.productName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-400">
                  <PackageIcon className="h-16 w-16" />
                </div>
              )}
            </div>

            {product.images.length > 1 ? (
              <div className="grid grid-cols-4 gap-3">
                {product.images.map((imageUrl, index) => (
                  <button
                    key={imageUrl}
                    type="button"
                    onClick={() => setSelectedImageIndex(index)}
                    className={`aspect-square overflow-hidden rounded-xl border bg-slate-100 transition-all ${
                      selectedImageIndex === index
                        ? 'border-blue-600 ring-2 ring-blue-600/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <img
                      src={imageUrl}
                      alt={`${product.productName} view ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Product information */}
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">{getCategoryLabel(product.category)}</Badge>
              {isAdmin ? (
                <Badge tone={getStockMeta(product.stockQuantity).tone}>
                  {getStockMeta(product.stockQuantity).label} ({product.stockQuantity})
                </Badge>
              ) : null}
            </div>

            <p className="mt-4 text-sm font-medium text-slate-500">{product.brand}</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              {product.productName}
            </h1>

            {/* Reviews are strictly Admin-only */}
            {isAdmin ? (
              <div className="mt-3">
                <RatingStars rating={product.averageRating} totalReviews={product.totalReviews} />
              </div>
            ) : null}

            <div className="mt-6 flex items-baseline gap-3">
              <span className="text-3xl font-bold tabular-nums text-slate-900">
                {formatCurrency(product.price)}
              </span>
              {isAdmin ? (
                <span className="text-xs font-medium text-slate-500">
                  {product.stockQuantity} units in stock
                </span>
              ) : null}
            </div>

            <div className="mt-6 border-t border-slate-200 pt-6">
              <h2 className="text-sm font-semibold text-slate-900">Description</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {product.description}
              </p>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {errorMessage}
              </div>
            ) : null}

            {isAdmin ? (
              <div className="mt-8 space-y-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-brand-900">Admin Stock &amp; Reviews</h2>
                    <p className="text-xs text-slate-600">
                      Only visible to Admin — customers &amp; plumbers cannot see stock or reviews.
                    </p>
                  </div>
                  <ButtonLink
                    href={`/admin/products/${encodeURIComponent(product.id)}/edit`}
                    variant="outline"
                    size="sm"
                  >
                    Edit Full Product
                  </ButtonLink>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={stockDraft}
                    onChange={(event) => setStockDraft(event.target.value)}
                    aria-label="New stock quantity"
                    className="h-10 w-28 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold tabular-nums"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isUpdatingStock}
                    onClick={() => void handleAdminSaveStock(product.stockQuantity + 5)}
                  >
                    +5 Stock
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isUpdatingStock}
                    onClick={() => void handleAdminSaveStock(product.stockQuantity + 10)}
                  >
                    +10 Stock
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={isUpdatingStock}
                    onClick={() => void handleAdminSaveStock(Number(stockDraft))}
                  >
                    {isUpdatingStock ? 'Saving...' : 'Save Stock'}
                  </Button>
                </div>
              </div>
            ) : isPlumber ? (
              <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                Purchasing is restricted to customer accounts.{' '}
                <Link href="/plumber/dashboard" className="font-semibold text-blue-600">
                  Open Plumber Panel →
                </Link>
              </div>
            ) : (
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="inline-flex h-12 items-center rounded-lg border border-slate-300 bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                    className="px-3.5 text-lg font-medium text-slate-700 disabled:text-slate-300"
                  >
                    −
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={product.stockQuantity <= 0 || quantity >= product.stockQuantity}
                    onClick={() => setQuantity((prev) => Math.min(product.stockQuantity, prev + 1))}
                    className="px-3.5 text-lg font-medium text-slate-700 disabled:text-slate-300"
                  >
                    +
                  </button>
                </div>

                <Button
                  size="lg"
                  variant="outline"
                  disabled={product.stockQuantity <= 0}
                  onClick={handleAddToCart}
                  className="flex-1"
                >
                  {product.stockQuantity > 0 ? 'Add to Cart' : 'Currently Unavailable'}
                </Button>

                <Button
                  size="lg"
                  disabled={product.stockQuantity <= 0}
                  onClick={handleBuyNow}
                  className="flex-1"
                >
                  {product.stockQuantity > 0 ? 'Buy Now' : 'Unavailable'}
                </Button>
              </div>
            )}

            {notice ? (
              <div
                role="status"
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
              >
                <p>{notice}</p>
                {!isAdmin && !isPlumber ? (
                  <div className="flex gap-2">
                    <ButtonLink href="/cart" variant="outline" size="sm">
                      View cart
                    </ButtonLink>
                    <ButtonLink href="/checkout" variant="primary" size="sm">
                      Checkout
                    </ButtonLink>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="mt-8 grid gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5">
                <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">Quality verified</p>
                  <p className="text-xs text-slate-500">Specs &amp; brand clearly documented</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5">
                <TruckIcon className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">Installation ready</p>
                  <p className="text-xs text-slate-500">
                    <Link href="/plumbers" className="text-blue-600 hover:underline">
                      Pair with a local plumber
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
