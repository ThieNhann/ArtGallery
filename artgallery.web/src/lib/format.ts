const priceFormatter = new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 0,
});

export function formatPrice(value: number): string {
  return `${priceFormatter.format(value)} ₫`;
}

export function formatDimensions(widthCm: number, heightCm: number): string {
  const trim = (value: number) =>
    Number.isInteger(value) ? String(value) : value.toFixed(1);
  return `${trim(widthCm)} × ${trim(heightCm)} cm`;
}

export function formatEdition(index: number, total: number): string {
  return `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
}