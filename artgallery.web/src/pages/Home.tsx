import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getPaintings } from '../api/publicApi';
import { ArtworkVisual } from '../components/ArtworkVisual';
import { CatalogState } from '../components/CatalogState';
import { WorkDetail } from '../components/WorkDetail';
import { WorkStrip } from '../components/WorkStrip';
import { formatDimensions, formatEdition, formatPrice } from '../lib/format';

const homeQuery = {
  page: 1,
  pageSize: 12,
  order: 'Title' as const,
};

export function Home() {
  const { data, isPending, refetch } = useQuery({
    queryKey: ['paintings', 'home'],
    queryFn: ({ signal }) => getPaintings(homeQuery, signal),
  });
  const works = data?.response.items ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    if (works.length > 0 && !works.some((work) => work.id === selectedId)) {
      setSelectedId(works[0].id);
    }
  }, [works, selectedId]);

  const selected = useMemo(
    () => works.find((work) => work.id === selectedId) ?? works[0],
    [works, selectedId],
  );

  return (
    <div className="home-page">
      <section className="hero" aria-labelledby="hero-title">
        {isPending ? (
          <CatalogState status="loading" />
        ) : !selected ? (
          <CatalogState status="empty" />
        ) : (
          <>
            <div className="hero__room">
              <button
                key={selected.id}
                className="hero__plane"
                type="button"
                onClick={() => setDetailOpen(true)}
                aria-label={`View details for ${selected.title}`}
              >
                <ArtworkVisual painting={selected} detail />
              </button>
            </div>
            <aside className="hero__condition">
              <div className="hero__condition-top">
                <span>{formatEdition(works.indexOf(selected), works.length)}</span>
                <span>Available</span>
              </div>
              <div className="hero__condition-main">
                <h1 id="hero-title">{selected.title}</h1>
                <p>{selected.medium}</p>
                <dl>
                  <div>
                    <dt>Dimensions</dt>
                    <dd>{formatDimensions(selected.widthCm, selected.heightCm)}</dd>
                  </div>
                  <div>
                    <dt>Year</dt>
                    <dd>{selected.year ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Price</dt>
                    <dd>{formatPrice(selected.price)}</dd>
                  </div>
                </dl>
                <button className="text-button" type="button" onClick={() => setDetailOpen(true)}>
                  View work
                </button>
              </div>
              <p className="hero__condition-bottom">One original. No reproduction.</p>
            </aside>
          </>
        )}
      </section>

      <section className="home-index" aria-labelledby="home-index-title">
        <div className="home-index__intro">
          <h2 id="home-index-title">Available works</h2>
          <p>
            {data?.source === 'seed'
              ? 'Showing seeded catalog data while the API is unavailable.'
              : 'Read from the live catalog.'}
          </p>
          <Link className="text-button" to="/works">
            Open the index
          </Link>
          {data?.source === 'seed' && (
            <button className="text-button text-button--quiet" type="button" onClick={() => void refetch()}>
              Retry live catalog
            </button>
          )}
        </div>
        <WorkStrip works={works} activeId={selected?.id} onSelect={setSelectedId} />
      </section>

      {detailOpen && selected && (
        <WorkDetail painting={selected} onClose={() => setDetailOpen(false)} />
      )}
    </div>
  );
}