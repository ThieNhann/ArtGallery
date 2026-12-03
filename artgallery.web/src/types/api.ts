export interface Painting {
  id: string;
  title: string;
  description: string | null;
  price: number;
  widthCm: number;
  heightCm: number;
  medium: string;
  year: number | null;
  isFramed: boolean;
  categoryName: string | null;
  thumbnailUrl: string | null;
  images?: PaintingImage[];
}

export interface PaintingImage {
  id: string;
  thumbUrl: string;
  mediumUrl: string;
  fullUrl: string;
  width: number;
  height: number;
  sortOrder: number;
}

export interface PaintingsResponse {
  items: Painting[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export type PaintingOrder =
  | 'Title'
  | 'PriceAsc'
  | 'PriceDesc'
  | 'YearAsc'
  | 'YearDesc';

export interface PaintingsQuery {
  page: number;
  pageSize: number;
  search?: string;
  medium?: string;
  minPrice?: number;
  maxPrice?: number;
  order: PaintingOrder;
}

export interface CartItem {
  id: string;
  paintingId: string;
  title: string;
  price: number;
  widthCm: number;
  heightCm: number;
  medium: string;
  year: number | null;
  categoryName: string | null;
  thumbnailUrl: string | null;
}

export interface Cart {
  id: string;
  items: CartItem[];
  subtotal: number;
}

export type PaymentMethod = 'BankTransfer' | 'CashOnDelivery';
export type OrderStatus =
  | 'Pending'
  | 'Paid'
  | 'Processing'
  | 'Shipped'
  | 'Completed'
  | 'Cancelled'
  | 'Refunded';
export type PaymentStatus = 'Unpaid' | 'Paid' | 'Failed' | 'Refunded';

export interface CreateOrderInput {
  shippingAddress: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  paymentMethod: PaymentMethod;
}

export interface OrderItem {
  paintingId: string | null;
  paintingTitle: string;
  priceAtPurchase: number;
}

export interface Order {
  id: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  shippingAddress: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  createdAt: string;
  reservedUntil: string | null;
  bankAccountInfo: string | null;
  items: OrderItem[];
}

export type PaintingStatus = 'Available' | 'Reserved' | 'Sold' | 'Hidden';

export interface AdminPainting {
  id: string;
  title: string;
  description: string | null;
  price: number;
  widthCm: number;
  heightCm: number;
  medium: string;
  year: number | null;
  isFramed: boolean;
  status: PaintingStatus;
  categoryId: string | null;
  categoryName: string | null;
  imageUrl: string | null;
  images: PaintingImage[];
}

export interface AdminPaintingInput {
  title: string;
  description: string | null;
  price: number;
  widthCm: number;
  heightCm: number;
  medium: string;
  year: number | null;
  isFramed: boolean;
  status: PaintingStatus;
  categoryId: string | null;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
}

export interface AdminSiteSettings {
  shopName: string;
  artistName: string;
  artistBio: string | null;
  artistPhotoUrl: string | null;
  logoUrl: string | null;
  primaryColor: string | null;
  contactEmail: string | null;
  bankAccountInfo: string | null;
  returnPolicy: string | null;
  flatShippingFee: number;
  reservationMinutes: number;
}

export type UpdateSiteSettingsInput = AdminSiteSettings;