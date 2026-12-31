'use client';

import type { ProductDto } from '@my-water-rule/shared';
import Link from 'next/link';

import { useAuth } from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/Badge';
import { PackageIcon } from '@/components/ui/Icons';
import { RatingStars } from '@/components/ui/RatingStars';
import { getCategoryLabel } from '@/lib/categories';
import { formatCurrency, getStockMeta } from '@/lib/format';

interface ProductCardProps {
  product: ProductDto;
}

export function ProductCard({ product }: ProductCardProps) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const stockMeta = getStockMeta(product.stockQuantity);
  const coverImage = product.images[0];

  return (
    <Link
      href={`/products/${encodeURIComponent(product.id)}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {coverImage ? (
          <img
            src={coverImage}
            alt={product.productName}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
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
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium text-slate-500">{product.brand}</p>
        <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900 transition-colors group-hover:text-blue-700">
          {product.productName}
        </h3>

        {/* Reviews & Stock are strictly Admin-only (hidden from customers, guests, and plumbers) */}
        {isAdmin ? (
          <div className="mt-2.5">
            <RatingStars rating={product.averageRating} totalReviews={product.totalReviews} />
          </div>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="text-base font-bold tabular-nums text-slate-900">
            {formatCurrency(product.price)}
          </span>
          {isAdmin ? (
            <Badge tone={stockMeta.tone}>Stock: {product.stockQuantity}</Badge>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
