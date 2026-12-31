export interface ApiSuccessResponse<TData> {
  success: true;
  message?: string;
  data: TData;
}

export interface ApiErrorDetail {
  message: string;
  code?: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
}

export type ApiResponse<TData> = ApiSuccessResponse<TData> | ApiErrorResponse;

export type DatabaseConnectionStatus =
  'connected' | 'connecting' | 'disconnected' | 'disconnecting';

export interface HealthStatusData {
  status: 'ok' | 'degraded';
  serviceName: string;
  environment: string;
  databaseStatus: DatabaseConnectionStatus;
  timestamp: string;
}

export type UserRole = 'customer' | 'admin' | 'plumber';

export interface AuthUserDto {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  avatarUrl?: string;
  businessName?: string;
  bio?: string;
  role: UserRole;
  isActive: boolean;
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ProductCategory =
  | 'pipes'
  | 'fittings'
  | 'faucets'
  | 'valves'
  | 'waterHeaters'
  | 'drainage'
  | 'pumps'
  | 'accessories'
  | 'tools'
  | 'other';

export interface ProductDto {
  id: string;
  productName: string;
  slug: string;
  description: string;
  category: ProductCategory;
  brand: string;
  price: number;
  stockQuantity: number;
  images: string[];
  averageRating: number;
  totalReviews: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlumberDto {
  id: string;
  userId: string;
  fullName: string;
  profileImageUrl?: string;
  experienceYears: number;
  specializations: string[];
  bio: string;
  serviceAreas: string[];
  hourlyRate: number;
  averageRating: number;
  totalReviews: number;
  isAvailable: boolean;
  isVerified: boolean;
  isMaster?: boolean;
}

export interface AdminActivityItemDto {
  id: string;
  type: 'product' | 'order' | 'booking';
  title: string;
  subtitle: string;
  timestamp: string;
}

export interface LowStockProductDto {
  id: string;
  productName: string;
  brand: string;
  stockQuantity: number;
}

export interface AvailablePlumberBriefDto {
  id: string;
  fullName: string;
  serviceAreas: string[];
  hourlyRate: number;
  isMaster: boolean;
}

export interface AdminDashboardSummaryDto {
  totalProducts: number;
  activeProducts: number;
  totalInventory: number;
  lowStockProductsCount: number;
  lowStockProducts: LowStockProductDto[];
  totalOrders: number;
  paidOrdersCount: number;
  totalCustomers: number;
  pendingBookings: number;
  availablePlumbersCount: number;
  availablePlumbers: AvailablePlumberBriefDto[];
  totalRevenue: number;
  recentActivity: AdminActivityItemDto[];
}

export type PaymentMethod = 'card' | 'upi' | 'netBanking' | 'cashOnDelivery';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type OrderStatus =
  'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItemDto {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface OrderSummaryDto {
  id: string;
  customerId: string;
  itemCount: number;
  items?: OrderItemDto[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt: string;
}

export interface OrderDetailDto extends OrderSummaryDto {
  items: OrderItemDto[];
  shippingAddress: AddressDto;
  checkoutGroupId?: string;
  updatedAt: string;
}

export type BookingStatus =
  'pending' | 'confirmed' | 'assigned' | 'inProgress' | 'completed' | 'cancelled';

export interface AddressDto {
  recipientName: string;
  phoneNumber: string;
  streetLine1: string;
  streetLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface BookingSummaryDto {
  id: string;
  customerId: string;
  customerName?: string;
  customerCity?: string;
  plumberId: string | null;
  plumberName?: string;
  // Visible to customer once admin approves & shares the booking (and to admin).
  plumberPhone?: string;
  serviceType: string;
  scheduledAt: string;
  // Visible to customer & admin only; strictly omitted from plumber API responses.
  serviceCharge?: number;
  // Visible to plumber & admin only; admin sets this payout amount during handover.
  plumberPayout?: number | null;
  bookingStatus: BookingStatus;
  checkoutGroupId?: string;
  createdAt: string;
}

export interface BookingDetailDto extends BookingSummaryDto {
  description: string;
  serviceAddress: AddressDto;
  updatedAt: string;
}

export interface PlumberDashboardDto {
  profile: PlumberDto | null;
  pendingBookings: number;
  activeBookings: number;
  completedServices: number;
  totalBookings: number;
  recentBookings: BookingSummaryDto[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedListResponse<TItem> {
  items: TItem[];
  pagination?: PaginationMeta;
}

export interface AboutAchievementDto {
  value: string;
  label: string;
  detail: string;
}

export interface AboutProjectDto {
  id: string;
  title: string;
  category: string;
  location: string;
  year: string;
  imageUrl?: string;
  summary: string;
  highlights: string[];
}

export interface AboutPrincipleDto {
  title: string;
  description: string;
}

export interface AboutContentDto {
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  heroImageUrl?: string;
  achievements: AboutAchievementDto[];
  projects: AboutProjectDto[];
  principles: AboutPrincipleDto[];
  updatedAt?: string;
}
