'use client';

import type { ProductDto } from '@my-water-rule/shared';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { ProductForm } from '@/components/admin/ProductForm';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { getAdminProductById } from '@/lib/api/admin.api';
import { ApiRequestError } from '@/lib/api/client';

export default function EditAdminProductPage() {
  const params = useParams<{ productId: string }>();
  const productId = params?.productId ?? '';

  const [product, setProduct] = useState<ProductDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadProduct = useCallback(async () => {
    if (!productId) {
      return;
    }

    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);
    try {
      const data = await getAdminProductById(productId);
      setProduct(data);
    } catch (error) {
      if (error instanceof ApiRequestError && error.statusCode === 404) {
        setNotFound(true);
      } else {
        setErrorMessage(
          error instanceof ApiRequestError ? error.message : 'Unable to load product.',
        );
      }
      setProduct(null);
    } finally {
      setIsLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
        <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-32 w-full animate-pulse rounded bg-slate-100" />
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title="Product not found"
        description="The product you tried to edit does not exist."
        actionLabel="Back to products"
        actionHref="/admin/products"
      />
    );
  }

  if (errorMessage || !product) {
    return (
      <ErrorState
        title="Unable to load product for editing"
        message={errorMessage ?? 'Product could not be loaded.'}
        onRetry={() => void loadProduct()}
      />
    );
  }

  return <ProductForm mode="edit" initialProduct={product} />;
}
