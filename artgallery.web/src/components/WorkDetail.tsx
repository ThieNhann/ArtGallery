import type { Painting } from '../types/api';
import { ArtworkVisual } from './ArtworkVisual';
import { formatDimensions, formatPrice } from '../lib/format';

interface WorkDetailProps {
  painting: Painting;
  onClose: () => void;
}

export function WorkDetail({ painting, onClose }: WorkDetailProps) {
  return (
    <section className="work-detail" aria-label={`Details for ${painting.title}`}>
      <button className="work-detail__close" type="button" onClick={onClose}>
        Close
      </button>
      <ArtworkVisual painting={painting} detail />
      <div className="work-detail__facts">
        <h2>{painting.title}</h2>
        {painting.description && <p className="work-detail__description">{painting.description}</p>}
        <dl>
          <div><dt>Medium</dt><dd>{painting.medium}</dd></div>
          <div><dt>Dimensions</dt><dd>{formatDimensions(painting.widthCm, painting.heightCm)}</dd></div>
          <div><dt>Year</dt><dd>{painting.year ?? 'Not recorded'}</dd></div>
          <div><dt>Frame</dt><dd>{painting.isFramed ? 'Included' : 'Not included'}</dd></div>
          <div><dt>Collection</dt><dd>{painting.categoryName ?? 'Unassigned'}</dd></div>
          <div><dt>Price</dt><dd>{formatPrice(painting.price)}</dd></div>
        </dl>
        <p className="work-detail__availability">Available · one original</p>
      </div>
    </section>
  );
}