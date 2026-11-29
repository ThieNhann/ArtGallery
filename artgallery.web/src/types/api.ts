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