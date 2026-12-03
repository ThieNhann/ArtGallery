import type { Painting } from '../types/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { addCartItem } from '../api/cartApi';
import { useAuth } from '../auth/AuthContext';
import { ArtworkVisual } from './ArtworkVisual';
import { formatDimensions, formatPrice } from '../lib/format';
import { useEffect, useState } from 'react';

interface WorkDetailProps {
  painting: Painting;
  onClose: () => void;
}

export function WorkDetail({ painting, onClose }: WorkDetailProps) {
  const { session } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('');
  const [selectedImageId, setSelectedImageId] = useState(painting.images?.[0]?.id ?? '');
  const images = painting.images ?? [];
  const selectedImage = images.find((image) => image.id === selectedImageId) ?? images[0];

  useEffect(() => {
    setSelectedImageId(painting.images?.[0]?.id ?? '');
  }, [painting.id, painting.images]);

  const addMutation = useMutation({
    mutationFn: () => addCartItem(painting.id),
    onSuccess: (cart) => {
      queryClient.setQueryData(['cart'], cart);
      setMessage('Added to cart');
    },
    onError: () => setMessage('This painting is no longer available'),
  });

  const handleAdd = () => {
    if (!session) {
      navigate('/login');
      return;
    }
    setMessage('');
    addMutation.mutate();
  };

  return (
    <section className="work-detail" aria-label={`Details for ${painting.title}`}>
      <button className="work-detail__close" type="button" onClick={onClose}>
        Close
      </button>
      <ArtworkVisual painting={painting} detail imageUrl={selectedImage?.fullUrl} />
      {images.length > 1 && (
        <div className="work-detail__gallery" aria-label="Painting photo gallery">
          {images.map((image, index) => (
            <button
              type="button"
              key={image.id}
              aria-label={`Show photo ${index + 1} of ${images.length}`}
              aria-pressed={selectedImage?.id === image.id}
              onClick={() => setSelectedImageId(image.id)}
            >
              <img src={image.thumbUrl} alt="" />
            </button>
          ))}
        </div>
      )}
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
        <button
          className="work-detail__add text-button"
          type="button"
          onClick={handleAdd}
          disabled={addMutation.isPending}
        >
          {addMutation.isPending ? 'Adding…' : 'Add to cart'}
        </button>
        {message && <p className="work-detail__message" role="status">{message}</p>}
      </div>
    </section>
  );
}