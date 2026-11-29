import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { getPaintings } from '../api/publicApi';
import { ArtworkVisual } from '../components/ArtworkVisual';
import { CatalogState } from '../components/CatalogState';
import { SearchIcon } from '../components/SearchIcon';
import { WorkDetail } from '../components/WorkDetail';
import { formatDimensions, formatPrice } from '../lib/format';
import type { Painting, PaintingOrder } from '../types/api';

const orderLabels: Array<{ value: PaintingOrder; label: string }> = [
  { value: 'Title', label: 'Title' },
  { value: 'PriceAsc', label: 'Price ↑' },
  { value: 'PriceDesc', label: 'Price ↓' },
  { value: 'YearDesc', label: 'Newest' },
  { value: 'YearAsc', label: 'Oldest' },
];

export function Works() {
  const [params, setParams] = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState(params.get('search') ?? '');
  const deferredSearch = useDeferredValue(search);
  const [medium, setMedium] = useState(params.get('medium') ?? '');
  const [maxPrice, setMaxPrice] = useState(params.get('maxPrice') ?? '');
  const [order, setOrder] = useState<PaintingOrder>(
    (params.get('order') as PaintingOrder) ?? 'Title',
  );
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Painting | null>(null);

  useEffect(() => {
    if (params.get('focus') === 'search') {
      searchRef.current?.focus();
      params.delete('focus');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (deferredSearch) next.set('search', deferredSearch);
    if (medium) next.set('medium', medium);
    if (maxPrice) next.set('maxPrice', maxPrice);
    if (order !== 'Title') next.set('order', order);
    setParams(next, { replace: true });
  }, [deferredSearch, medium, maxPrice, order, setParams]);

  const query = {
    page,
    pageSize: 12,
    search: deferredSearch || undefined,
    medium: medium || undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    order,
  };

  const { data, isPending, isFetching, error, refetch } = useQuery({
    queryKey: ['paintings', 'works', query],
    queryFn: ({ signal }) => getPaintings(query, signal),
  });

  const works = data?.response.items ?? [];
  const totalPages = data?.response.totalPages ?? 0;

  const clearFilters = () => {
    setSearch('');
    setMedium('');
    setMaxPrice('');
    setOrder('Title');
    setPage(1);
  };

  return (
    <div className="works-page">
      <header className="works-heading">
        <h1>Available works</h1>
        <p>
          {data?.source === 'seed'
            ? 'Seeded catalog data · API unavailable'
            : 'Live catalog · original physical paintings'}
        </p>
      </header>

      <section className="filters" aria-label="Catalog filters">
        <label className="filters__search">
          <span>Search</span>
          <span className="filters__input-wrap">
            <SearchIcon />
            <input
              ref={searchRef}
              type="search"
              value={search}
              placeholder="Title or description"
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </span>
        </label>
        <label>
          <span>Medium</span>
          <input
            type="text"
            value={medium}
            placeholder="Oil, acrylic…"
            onChange={(event) => {
              setMedium(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          <span>Maximum price</span>
          <input
            type="number"
            min="1"
            value={maxPrice}
            placeholder="No limit"
            onChange={(event) => {
              setMaxPrice(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          <span>Order</span>
          <select value={order} onChange={(event) => {
            setOrder(event.target.value as PaintingOrder);
            setPage(1);
          }}>
            {orderLabels.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button className="text-button filters__clear" type="button" onClick={clearFilters}>
          Clear
        </button>
      </section>

      <div className="works-count" role="status">
        {isFetching ? 'Reading…' : `${data?.response.totalCount ?? 0} works`}
      </div>

      {isPending ? (
        <CatalogState status="loading" />
      ) : error ? (
        <CatalogState status="error" onRetry={() => void refetch()} />
      ) : works.length === 0 ? (
        <CatalogState status="empty" />
      ) : (
        <ol className="work-index">
          {works.map((work, index) => (
            <li key={work.id}>
              <button type="button" onClick={() => setSelected(work)}>
                <span className="work-index__number">{String(index + 1).padStart(2, '0')}</span>
                <ArtworkVisual painting={work} />
                <span className="work-index__title">
                  <strong>{work.title}</strong>
                  <small>{work.categoryName ?? 'Unassigned'}</small>
                </span>
                <span className="work-index__medium">{work.medium}</span>
                <span className="work-index__size">
                  {formatDimensions(work.widthCm, work.heightCm)}
                  <small>{work.year ?? '—'}</small>
                </span>
                <span className="work-index__price">{formatPrice(work.price)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}

      {totalPages > 1 && (
        <nav className="pagination" aria-label="Catalog pages">
          <button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>
            Previous
          </button>
          <span>{page} / {totalPages}</span>
          <button type="button" disabled={page === totalPages} onClick={() => setPage((value) => value + 1)}>
            Next
          </button>
        </nav>
      )}

      {selected && <WorkDetail painting={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}