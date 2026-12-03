import { coldPalette } from '../lib/color';
import type { Painting } from '../types/api';

interface ArtworkVisualProps {
  painting: Painting;
  detail?: boolean;
  className?: string;
  imageUrl?: string | null;
}

export function ArtworkVisual({
  painting,
  detail = false,
  className = '',
  imageUrl,
}: ArtworkVisualProps) {
  const palette = coldPalette(painting.id);
  const photoUrl = imageUrl ?? painting.thumbnailUrl;

  if (photoUrl) {
    return (
      <div className={`artwork-visual artwork-visual--photo ${className}`}>
        <img
          src={photoUrl}
          alt={`${painting.title}, ${painting.medium}`}
          loading={detail ? 'eager' : 'lazy'}
        />
      </div>
    );
  }

  return (
    <div
      className={`artwork-visual artwork-visual--synthetic ${className}`}
      style={
        {
          '--paint-ground': palette.ground,
          '--paint-light': palette.light,
          '--paint-middle': palette.middle,
          '--paint-deep': palette.deep,
          '--paint-accent': palette.accent,
          '--paint-ratio': `${Math.min(1.55, Math.max(0.62, painting.widthCm / painting.heightCm))}`,
        } as React.CSSProperties
      }
      role="img"
      aria-label={`Synthetic cold-color study representing ${painting.title}; a photograph has not been supplied`}
    >
      <span className="artwork-visual__field" />
      <span className="artwork-visual__horizon" />
      <span className="artwork-visual__form" />
      <span className="artwork-visual__grain" aria-hidden="true" />
      {detail && <span className="artwork-visual__note">Synthetic study · photograph pending</span>}
    </div>
  );
}