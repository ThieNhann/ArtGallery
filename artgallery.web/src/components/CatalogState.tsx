interface CatalogStateProps {
  status: 'loading' | 'error' | 'empty';
  onRetry?: () => void;
}

export function CatalogState({ status, onRetry }: CatalogStateProps) {
  const copy = {
    loading: ['Reading the collection', 'The available works are being loaded.'],
    error: ['Collection unavailable', 'The gallery could not be reached.'],
    empty: ['No works match', 'Try a wider search or clear the filters.'],
  }[status];

  return (
    <div className="catalog-state" role="status">
      <span className="catalog-state__line" aria-hidden="true" />
      <h2>{copy[0]}</h2>
      <p>{copy[1]}</p>
      {status === 'error' && onRetry && (
        <button className="text-button" type="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}