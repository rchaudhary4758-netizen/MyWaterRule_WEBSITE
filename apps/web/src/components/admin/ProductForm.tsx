'use client';

import type { ProductCategory, ProductDto } from '@my-water-rule/shared';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';

import { Button, ButtonLink } from '@/components/ui/Button';
import { AlertCircleIcon, CloseIcon } from '@/components/ui/Icons';
import { createProduct, updateProduct } from '@/lib/api/admin.api';
import { ApiRequestError } from '@/lib/api/client';
import { PRODUCT_CATEGORY_LIST } from '@/lib/categories';

const ALL_CATEGORIES: Array<{ value: ProductCategory; label: string }> = [
  ...PRODUCT_CATEGORY_LIST.map((item) => ({ value: item.value, label: item.label })),
  { value: 'accessories', label: 'Accessories' },
  { value: 'other', label: 'Other' },
];

interface ProductFormProps {
  mode: 'create' | 'edit';
  initialProduct?: ProductDto;
}

export function ProductForm({ mode, initialProduct }: ProductFormProps) {
  const router = useRouter();

  const [productName, setProductName] = useState(initialProduct?.productName ?? '');
  const [slug, setSlug] = useState(initialProduct?.slug ?? '');
  const [description, setDescription] = useState(initialProduct?.description ?? '');
  const [category, setCategory] = useState<ProductCategory>(initialProduct?.category ?? 'pipes');
  const [brand, setBrand] = useState(initialProduct?.brand ?? '');
  const [price, setPrice] = useState(initialProduct ? String(initialProduct.price) : '');
  const [stockQuantity, setStockQuantity] = useState(
    initialProduct ? String(initialProduct.stockQuantity) : '0',
  );
  const [images, setImages] = useState<string[]>(initialProduct?.images ?? []);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [isActive, setIsActive] = useState(initialProduct?.isActive ?? true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  function handleAddImage() {
    setImageError(null);
    const trimmed = imageUrlInput.trim();
    if (!trimmed) {
      return;
    }

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setImageError('Image URL must start with http:// or https://');
        return;
      }
    } catch {
      setImageError('Please enter a valid image URL.');
      return;
    }

    if (images.includes(trimmed)) {
      setImageError('This image URL is already added.');
      return;
    }

    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
  }

  function handleRemoveImage(urlToRemove: string) {
    setImages((prev) => prev.filter((url) => url !== urlToRemove));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsedPrice = Number(price);
    const parsedStock = Number(stockQuantity);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setErrorMessage('Price must be a valid non-negative number.');
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setErrorMessage('Stock quantity must be a whole number (0 or greater).');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        productName: productName.trim(),
        slug: slug.trim() || undefined,
        description: description.trim(),
        category,
        brand: brand.trim(),
        price: parsedPrice,
        stockQuantity: parsedStock,
        images,
        isActive,
      };

      if (mode === 'create') {
        await createProduct(payload);
      } else if (initialProduct) {
        await updateProduct(initialProduct.id, payload);
      }

      router.push('/admin/products');
      router.refresh();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Unable to save product right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {mode === 'create' ? 'Add New Product' : 'Edit Product'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {mode === 'create'
            ? 'Publish a plumbing hardware item to the my_waterRule catalog.'
            : 'Update product details, pricing, stock quantity, or visibility status.'}
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="product-name" className="block text-sm font-medium text-slate-700">
            Product name *
          </label>
          <input
            id="product-name"
            type="text"
            required
            minLength={2}
            value={productName}
            onChange={(event) => setProductName(event.target.value)}
            placeholder="e.g. Heavy Duty Brass Ball Valve 1 inch"
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label htmlFor="product-brand" className="block text-sm font-medium text-slate-700">
            Brand *
          </label>
          <input
            id="product-brand"
            type="text"
            required
            value={brand}
            onChange={(event) => setBrand(event.target.value)}
            placeholder="e.g. AquaPro"
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label htmlFor="product-category" className="block text-sm font-medium text-slate-700">
            Category *
          </label>
          <select
            id="product-category"
            value={category}
            onChange={(event) => setCategory(event.target.value as ProductCategory)}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            {ALL_CATEGORIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="product-price" className="block text-sm font-medium text-slate-700">
            Price (INR) *
          </label>
          <input
            id="product-price"
            type="number"
            required
            min="0"
            step="0.01"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            placeholder="450.00"
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label htmlFor="product-stock" className="block text-sm font-medium text-slate-700">
            Stock quantity *
          </label>
          <input
            id="product-stock"
            type="number"
            required
            min="0"
            step="1"
            value={stockQuantity}
            onChange={(event) => setStockQuantity(event.target.value)}
            placeholder="0"
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="product-slug" className="block text-sm font-medium text-slate-700">
            URL slug <span className="font-normal text-slate-400">(optional — auto-generated)</span>
          </label>
          <input
            id="product-slug"
            type="text"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            placeholder="heavy-duty-brass-ball-valve-1-inch"
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="product-description" className="block text-sm font-medium text-slate-700">
            Description *
          </label>
          <textarea
            id="product-description"
            required
            rows={4}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Specify material, thread size, pressure rating, and compatibility..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        {/* Product image URLs */}
        <div className="sm:col-span-2">
          <label htmlFor="product-image-url" className="block text-sm font-medium text-slate-700">
            Product images (URLs)
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="product-image-url"
              type="url"
              value={imageUrlInput}
              onChange={(event) => setImageUrlInput(event.target.value)}
              placeholder="https://example.com/product-image.jpg"
              className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <Button type="button" variant="outline" onClick={handleAddImage}>
              Add image
            </Button>
          </div>
          {imageError ? <p className="mt-1.5 text-xs text-rose-600">{imageError}</p> : null}

          {images.length > 0 ? (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {images.map((url) => (
                <div
                  key={url}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                >
                  <img src={url} alt="Product preview" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    aria-label="Remove image"
                    onClick={() => handleRemoveImage(url)}
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white opacity-90 hover:bg-rose-600"
                  >
                    <CloseIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">No images added yet.</p>
          )}
        </div>

        {/* Active / Inactive status */}
        <div className="sm:col-span-2">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="text-sm font-medium text-slate-900">Active in storefront</p>
              <p className="text-xs text-slate-500">
                Inactive products stay hidden from customers until activated.
              </p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
          </label>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
        <ButtonLink href="/admin/products" variant="outline">
          Cancel
        </ButtonLink>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? mode === 'create'
              ? 'Creating product...'
              : 'Saving changes...'
            : mode === 'create'
              ? 'Create product'
              : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
