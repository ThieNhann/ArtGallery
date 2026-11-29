import type { Painting, PaintingsResponse } from '../types/api';

const fallbackPaintings: Painting[] = [
  {
    id: '44444444-4444-4444-8444-444444444444',
    title: 'Quiet Horizon',
    description: 'Soft evening colors settle over a distant coastline.',
    price: 12_500_000,
    widthCm: 60,
    heightCm: 80,
    medium: 'Oil on canvas',
    year: 2024,
    isFramed: true,
    categoryName: 'Landscapes',
    thumbnailUrl: null,
  },
  {
    id: '55555555-5555-4555-8555-555555555555',
    title: 'Blue Geometry',
    description: 'Layered blue forms explore balance, movement, and light.',
    price: 9_800_000,
    widthCm: 50,
    heightCm: 50,
    medium: 'Acrylic on canvas',
    year: 2023,
    isFramed: false,
    categoryName: 'Abstract',
    thumbnailUrl: null,
  },
  {
    id: '66666666-6666-4666-8666-666666666666',
    title: 'Afternoon Fruit',
    description: 'A warm still life arranged in natural afternoon light.',
    price: 7_600_000,
    widthCm: 40,
    heightCm: 60,
    medium: 'Oil on canvas',
    year: 2022,
    isFramed: true,
    categoryName: 'Still Life',
    thumbnailUrl: null,
  },
];

export function fallbackResponse(query: {
  page: number;
  pageSize: number;
  search?: string;
  medium?: string;
  minPrice?: number;
  maxPrice?: number;
  order: string;
}): PaintingsResponse {
  const needle = query.search?.trim().toLowerCase() ?? '';
  const medium = query.medium?.trim().toLowerCase() ?? '';
  let items = fallbackPaintings.filter((painting) => {
    const matchesSearch =
      needle.length === 0 ||
      painting.title.toLowerCase().includes(needle) ||
      painting.description?.toLowerCase().includes(needle);
    const matchesMedium =
      medium.length === 0 || painting.medium.toLowerCase().includes(medium);
    const matchesMin = query.minPrice === undefined || painting.price >= query.minPrice;
    const matchesMax = query.maxPrice === undefined || painting.price <= query.maxPrice;
    return matchesSearch && matchesMedium && matchesMin && matchesMax;
  });

  items = [...items].sort((a, b) => {
    switch (query.order) {
      case 'PriceAsc':
        return a.price - b.price || a.title.localeCompare(b.title);
      case 'PriceDesc':
        return b.price - a.price || a.title.localeCompare(b.title);
      case 'YearAsc':
        return (a.year ?? 0) - (b.year ?? 0) || a.title.localeCompare(b.title);
      case 'YearDesc':
        return (b.year ?? 0) - (a.year ?? 0) || a.title.localeCompare(b.title);
      default:
        return a.title.localeCompare(b.title);
    }
  });

  const start = (query.page - 1) * query.pageSize;
  return {
    items: items.slice(start, start + query.pageSize),
    page: query.page,
    pageSize: query.pageSize,
    totalCount: items.length,
    totalPages: Math.ceil(items.length / query.pageSize),
  };
}