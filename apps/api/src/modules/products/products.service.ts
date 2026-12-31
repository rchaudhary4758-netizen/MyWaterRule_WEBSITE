import type {
  AdminActivityItemDto,
  AdminDashboardSummaryDto,
  PaginatedListResponse,
  ProductDto,
} from '@my-water-rule/shared';

import { BookingModel } from '../../models/booking.model.js';
import { OrderModel } from '../../models/order.model.js';
import { PlumberModel } from '../../models/plumber.model.js';
import { UserModel } from '../../models/user.model.js';
import { CACHE_KEYS, cacheService } from '../../services/cache.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { isDuplicateKeyError } from '../../utils/mongoErrors.js';
import { type ProductDocument, ProductModel } from './products.model.js';
import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from './products.validation.js';

function slugifyProductName(productName: string): string {
  const baseSlug = productName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return baseSlug || 'product';
}

function escapeRegex(rawValue: string): string {
  return rawValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toProductDto(product: ProductDocument): ProductDto {
  return {
    id: String(product._id),
    productName: product.productName,
    slug: product.slug,
    description: product.description,
    category: product.category,
    brand: product.brand,
    price: product.price,
    stockQuantity: product.stockQuantity,
    images: product.images,
    averageRating: product.averageRating,
    totalReviews: product.totalReviews,
    isActive: product.isActive,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export class ProductsService {
  async listProducts(
    query: ListProductsQuery,
    options: { includeInactive?: boolean } = {},
  ): Promise<PaginatedListResponse<ProductDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};
    const cacheKey = !options.includeInactive
      ? `${CACHE_KEYS.PUBLIC_PRODUCTS_PREFIX}${JSON.stringify({
          page,
          limit,
          category: query.category ?? '',
          brand: query.brand ?? '',
          search: query.search ?? '',
        })}`
      : null;

    if (!options.includeInactive) {
      filter.isActive = true;
    } else if (query.isActive !== undefined) {
      filter.isActive = query.isActive === 'true';
    }

    if (query.category) {
      filter.category = query.category;
    }

    if (query.brand) {
      filter.brand = { $regex: escapeRegex(query.brand), $options: 'i' };
    }

    if (query.search) {
      const searchPattern = { $regex: escapeRegex(query.search), $options: 'i' };
      filter.$or = [
        { productName: searchPattern },
        { description: searchPattern },
        { brand: searchPattern },
      ];
    }

    const loadProducts = async (): Promise<PaginatedListResponse<ProductDto>> => {
      const [items, totalItems] = await Promise.all([
        ProductModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
        ProductModel.countDocuments(filter),
      ]);

      return {
        items: items.map((item) => toProductDto(item)),
        pagination: {
          page,
          limit,
          totalItems,
          totalPages: Math.max(1, Math.ceil(totalItems / limit)),
        },
      };
    };

    if (cacheKey) {
      // Cache public catalog for 5 min with stampede coalescing (invalidated on every write).
      return cacheService.getOrSet(cacheKey, 300, loadProducts);
    }

    return loadProducts();
  }

  async getProductById(
    productId: string,
    options: { includeInactive?: boolean } = {},
  ): Promise<ProductDto> {
    const product = await ProductModel.findById(productId);
    if (!product || (!options.includeInactive && !product.isActive)) {
      throw ApiError.notFound('Product not found');
    }
    return toProductDto(product);
  }

  async createProduct(payload: CreateProductInput): Promise<ProductDto> {
    const slug = payload.slug?.trim() || slugifyProductName(payload.productName);

    const existing = await ProductModel.findOne({ slug }).select('_id');
    if (existing) {
      throw ApiError.conflict(`A product with slug "${slug}" already exists`);
    }

    try {
      const created = await ProductModel.create({
        productName: payload.productName,
        slug,
        description: payload.description,
        category: payload.category,
        brand: payload.brand,
        price: payload.price,
        stockQuantity: payload.stockQuantity ?? 0,
        images: payload.images ?? [],
        isActive: payload.isActive ?? true,
      });

      cacheService.deleteByPrefix(CACHE_KEYS.PUBLIC_PRODUCTS_PREFIX);
      cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
      return toProductDto(created);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw ApiError.conflict(`A product with slug "${slug}" already exists`);
      }
      throw error;
    }
  }

  async updateProduct(productId: string, payload: UpdateProductInput): Promise<ProductDto> {
    if (payload.slug) {
      const conflicting = await ProductModel.findOne({
        slug: payload.slug,
        _id: { $ne: productId },
      }).select('_id');
      if (conflicting) {
        throw ApiError.conflict(`A product with slug "${payload.slug}" already exists`);
      }
    }

    try {
      const updated = await ProductModel.findByIdAndUpdate(
        productId,
        { $set: payload },
        { new: true, runValidators: true },
      );

      if (!updated) {
        throw ApiError.notFound('Product not found');
      }

      cacheService.deleteByPrefix(CACHE_KEYS.PUBLIC_PRODUCTS_PREFIX);
      cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
      return toProductDto(updated);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw ApiError.conflict('A product with that slug already exists');
      }
      throw error;
    }
  }

  async deleteProduct(productId: string): Promise<{ deletedProductId: string }> {
    const deleted = await ProductModel.findByIdAndDelete(productId);
    if (!deleted) {
      throw ApiError.notFound('Product not found');
    }
    cacheService.deleteByPrefix(CACHE_KEYS.PUBLIC_PRODUCTS_PREFIX);
    cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
    return { deletedProductId: String(deleted._id) };
  }

  async getAdminDashboardSummary(): Promise<AdminDashboardSummaryDto> {
    const cached = cacheService.get<AdminDashboardSummaryDto>(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
    if (cached) {
      return cached;
    }

    const [
      totalProducts,
      activeProducts,
      inventoryAgg,
      lowStockProducts,
      totalOrders,
      paidOrdersCount,
      paidOrderRevenueAgg,
      totalCustomers,
      pendingBookings,
      completedBookingRevenueAgg,
      availablePlumbersDocs,
      recentProducts,
      recentOrders,
      recentBookings,
    ] = await Promise.all([
      ProductModel.countDocuments({}),
      ProductModel.countDocuments({ isActive: true }),
      ProductModel.aggregate<{ totalInventory: number }>([
        { $group: { _id: null, totalInventory: { $sum: '$stockQuantity' } } },
      ]),
      ProductModel.find({ stockQuantity: { $lte: 5 } })
        .sort({ stockQuantity: 1 })
        .limit(6),
      OrderModel.countDocuments({}),
      OrderModel.countDocuments({ paymentStatus: 'paid' }),
      OrderModel.aggregate<{ total: number }>([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      UserModel.countDocuments({ role: 'customer' }),
      BookingModel.countDocuments({ bookingStatus: 'pending' }),
      BookingModel.aggregate<{ total: number }>([
        { $match: { bookingStatus: 'completed' } },
        { $group: { _id: null, total: { $sum: '$serviceCharge' } } },
      ]),
      PlumberModel.find({ isVerified: true, isAvailable: true })
        .sort({ isMaster: -1, averageRating: -1 })
        .limit(8),
      ProductModel.find({}).sort({ updatedAt: -1 }).limit(5),
      OrderModel.find({}).sort({ createdAt: -1 }).limit(3),
      BookingModel.find({}).sort({ createdAt: -1 }).limit(3),
    ]);

    const plumberUserIds = availablePlumbersDocs.map((p) => p.userId);
    const plumberUsers =
      plumberUserIds.length > 0
        ? await UserModel.find({ _id: { $in: plumberUserIds } }).select('fullName')
        : [];
    const plumberNameMap = new Map<string, string>(
      plumberUsers.map((u) => [String(u._id), u.fullName]),
    );

    const totalRevenue =
      (paidOrderRevenueAgg[0]?.total ?? 0) + (completedBookingRevenueAgg[0]?.total ?? 0);

    const recentActivity: AdminActivityItemDto[] = [
      ...recentProducts.map((product) => ({
        id: `product-${String(product._id)}`,
        type: 'product' as const,
        title: product.productName,
        subtitle: `${product.brand} · Stock: ${product.stockQuantity} · ${product.isActive ? 'Active' : 'Inactive'}`,
        timestamp: product.updatedAt.toISOString(),
      })),
      ...recentOrders.map((order) => ({
        id: `order-${String(order._id)}`,
        type: 'order' as const,
        title: `Order #${String(order._id).slice(-6).toUpperCase()}`,
        subtitle: `${order.items.length} item(s) · ${order.orderStatus} · ${order.paymentStatus}`,
        timestamp: order.createdAt.toISOString(),
      })),
      ...recentBookings.map((booking) => ({
        id: `booking-${String(booking._id)}`,
        type: 'booking' as const,
        title: `Booking #${String(booking._id).slice(-6).toUpperCase()}`,
        subtitle: `${booking.serviceType} · ${booking.serviceAddress?.city ?? ''} · ${booking.bookingStatus}`,
        timestamp: booking.createdAt.toISOString(),
      })),
    ]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 8);

    const summary: AdminDashboardSummaryDto = {
      totalProducts,
      activeProducts,
      totalInventory: inventoryAgg[0]?.totalInventory ?? 0,
      lowStockProductsCount: lowStockProducts.length,
      lowStockProducts: lowStockProducts.map((product) => ({
        id: String(product._id),
        productName: product.productName,
        brand: product.brand,
        stockQuantity: product.stockQuantity,
      })),
      totalOrders,
      paidOrdersCount,
      totalCustomers,
      pendingBookings,
      availablePlumbersCount: availablePlumbersDocs.length,
      availablePlumbers: availablePlumbersDocs.map((plumber) => ({
        id: String(plumber._id),
        fullName: plumberNameMap.get(String(plumber.userId)) ?? 'Plumber',
        serviceAreas: plumber.serviceAreas,
        hourlyRate: plumber.hourlyRate,
        isMaster: Boolean(plumber.isMaster),
      })),
      totalRevenue,
      recentActivity,
    };

    cacheService.set(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY, summary, 30);
    return summary;
  }
}

export const productsService = new ProductsService();
