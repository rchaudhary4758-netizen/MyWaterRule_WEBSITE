import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ProductCardSkeleton } from '@/components/products/ProductCardSkeleton';
import { ProductsCatalogClient } from '@/components/products/ProductsCatalogClient';

export const metadata: Metadata = {
  title: 'Products',
  description: 'Browse plumbing hardware, pipes, faucets, valves, and tools on my_waterRule.',
};

function CatalogFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[1, 2, 3, 4].map((index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<CatalogFallback />}>
      <ProductsCatalogClient />
    </Suspense>
  );
}
