import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { clearCart, getCart, removeCartItem } from '../api/cartApi';
import { formatDimensions, formatPrice } from '../lib/format';
import { useAuth } from '../auth/AuthContext';

export function Cart() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const cartQuery = useQuery({
    queryKey: ['cart'],
    queryFn: ({ signal }) => getCart(signal),
    enabled: Boolean(session),
  });

  const removeMutation = useMutation({
    mutationFn: removeCartItem,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });
  const clearMutation = useMutation({
    mutationFn: clearCart,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });

  if (!session) {
    return (
      <div className="cart-page">
        <header className="cart-heading"><h1>Cart</h1></header>
        <div className="cart-state">
          <p>Sign in to keep your selected originals together.</p>
          <Link className="text-button" to="/login">Login</Link>
        </div>
      </div>
    );
  }

  const cart = cartQuery.data;

  return (
    <div className="cart-page">
      <header className="cart-heading">
        <h1>Cart</h1>
        {cart && cart.items.length > 0 && (
          <button
            className="text-button text-button--quiet"
            type="button"
            onClick={() => clearMutation.mutate()}
            disabled={clearMutation.isPending}
          >
            Clear cart
          </button>
        )}
      </header>

      {cartQuery.isPending ? (
        <div className="cart-state">Reading cart…</div>
      ) : cartQuery.isError ? (
        <div className="cart-state">
          <h2>Could not read the cart</h2>
          <button className="text-button" type="button" onClick={() => void cartQuery.refetch()}>
            Try again
          </button>
        </div>
      ) : !cart || cart.items.length === 0 ? (
        <div className="cart-state">
          <p>No originals are held in your cart.</p>
          <Link className="text-button" to="/works">Browse works</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <ol className="cart-items" aria-label="Cart items">
            {cart.items.map((item) => (
              <li key={item.id}>
                {item.thumbnailUrl ? (
                  <img src={item.thumbnailUrl} alt="" />
                ) : (
                  <div className="cart-items__placeholder" aria-hidden="true" />
                )}
                <div className="cart-items__facts">
                  <h2>{item.title}</h2>
                  <p>{item.medium}</p>
                  <p>{formatDimensions(item.widthCm, item.heightCm)}{item.year ? ` · ${item.year}` : ''}</p>
                </div>
                <strong>{formatPrice(item.price)}</strong>
                <button
                  className="cart-items__remove"
                  type="button"
                  onClick={() => removeMutation.mutate(item.paintingId)}
                  disabled={removeMutation.isPending}
                >
                  Remove
                </button>
              </li>
            ))}
          </ol>
          <aside className="cart-summary" aria-label="Cart summary">
            <dl>
              <div><dt>Subtotal</dt><dd>{formatPrice(cart.subtotal)}</dd></div>
              <div><dt>Shipping</dt><dd>Calculated at checkout</dd></div>
            </dl>
            <button className="cart-summary__checkout" type="button" disabled>
              Checkout unavailable
            </button>
            <p>Checkout is not available in this build.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
