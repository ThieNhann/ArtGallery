import type { Painting } from '../types/api';
import { ArtworkVisual } from './ArtworkVisual';
import { formatEdition, formatPrice } from '../lib/format';

interface WorkStripProps {
  works: Painting[];
  activeId?: string;
  onSelect: (id: string) => void;
}

export function WorkStrip({ works, activeId, onSelect }: WorkStripProps) {
  if (works.length === 0) return null;

  return (
    <div className="work-strip" aria-label="Available works">
      {works.map((work, index) => (
        <button
          key={work.id}
          className={`work-strip__item${activeId === work.id ? ' is-active' : ''}`}
          type="button"
          onClick={() => onSelect(work.id)}
          aria-pressed={activeId === work.id}
        >
          <ArtworkVisual painting={work} />
          <span className="work-strip__caption">
            <span className="work-strip__title">{work.title}</span>
            <span className="work-strip__meta">
              {formatEdition(index, works.length)} · {formatPrice(work.price)}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}