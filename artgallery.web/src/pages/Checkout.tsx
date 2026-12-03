import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { getCart } from '../api/cartApi';
import { createOrder } from '../api/orderApi';
import { getPublicSettings } from '../api/publicApi';
import { useAuth } from '../auth/AuthContext';
import { apiErrorMessage } from '../lib/problem';
import { formatPrice } from '../lib/format';
import type { Order, PaymentMethod } from '../types/api';

export function Checkout() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const cartQuery = useQuery({
    queryKey: ['cart'],
    queryFn: ({ signal }) => getCart(signal),
    enabled: Boolean(session),
  });
  const settingsQuery = useQuery({
    queryKey: ['public-settings'],
    queryFn: getPublicSettings,
  });
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState(session?.email ?? '');
  const [contactPhone, setContactPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('BankTransfer');
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const checkoutMutation = useMutation({
    mutationFn: createOrder,
    onSuccess: (order) => {
      setCompletedOrder(order);
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  if (!session) return <Navigate to="/login" replace />;

  async function submitCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await checkoutMutation.mutateAsync({
      shippingAddress: shippingAddress.trim(),
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      paymentMethod,
    });
  }

  if (completedOrder) {
    return (
      <section className="checkout-page">
        <header className="checkout-heading">
          <p className="checkout-heading__label">Order placed</p>
          <h1>Thank you.</h1>
        </header>
        <div className="checkout-confirmation" role="status">
          <p className="checkout-confirmation__number">Order {completedOrder.id.slice(0, 8).toUpperCase()}</p>
          <dl>
            <div><dt>Total</dt><dd>{formatPrice(completedOrder.total)}</dd></div>
            <div><dt>Payment</dt><dd>{completedOrder.paymentMethod === 'BankTransfer' ? 'Bank transfer' : 'Cash on delivery'}</dd></div>
            {completedOrder.reservedUntil && (
              <div><dt>Reserved until</dt><dd>{new Date(completedOrder.reservedUntil).toLocaleString()}</dd></div>
            )}
          </dl>
          {completedOrder.bankAccountInfo && (
            <div className="checkout-confirmation__bank">
              <strong>Transfer details</strong>
              <p>{completedOrder.bankAccountInfo}</p>
            </div>
          )}
          <Link className="checkout-submit" to="/works">Continue browsing</Link>
        </div>
      </section>
    );
  }

  const cart = cartQuery.data;
  if (cartQuery.isPending) return <div className="checkout-state">Preparing checkout…</div>;
  if (cartQuery.isError) return <div className="checkout-state"><p>Could not read the cart.</p><button className="text-button" type="button" onClick={() => void cartQuery.refetch()}>Try again</button></div>;
  if (!cart || cart.items.length === 0) {
    return (
      <div className="checkout-state">
        <h1>Your cart is empty</h1>
        <Link className="text-button" to="/works">Browse works</Link>
      </div>
    );
  }

  const shipping = settingsQuery.data?.flatShippingFee ?? 0;
  const total = cart.subtotal + shipping;

  return (
    <section className="checkout-page">
      <header className="checkout-heading">
        <p className="checkout-heading__label">Secure checkout</p>
        <h1>Delivery & payment</h1>
      </header>
      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={submitCheckout}>
          <fieldset>
            <legend>Contact</legend>
            <label><span>Full name</span><input required maxLength={120} value={contactName} onChange={(event) => setContactName(event.target.value)} /></label>
            <label><span>Email</span><input required type="email" maxLength={254} value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} /></label>
            <label><span>Phone</span><input required type="tel" maxLength={32} value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} /></label>
          </fieldset>
          <fieldset>
            <legend>Delivery</legend>
            <label><span>Shipping address</span><textarea required minLength={5} maxLength={1000} value={shippingAddress} onChange={(event) => setShippingAddress(event.target.value)} /></label>
          </fieldset>
          <fieldset>
            <legend>Payment</legend>
            <label className="checkout-payment">
              <input type="radio" name="payment" value="BankTransfer" checked={paymentMethod === 'BankTransfer'} onChange={() => setPaymentMethod('BankTransfer')} />
              <span><strong>Bank transfer</strong><small>The artwork is reserved for {settingsQuery.data?.reservationMinutes ?? '—'} minutes.</small></span>
            </label>
            <label className="checkout-payment">
              <input type="radio" name="payment" value="CashOnDelivery" checked={paymentMethod === 'CashOnDelivery'} onChange={() => setPaymentMethod('CashOnDelivery')} />
              <span><strong>Cash on delivery</strong><small>Pay when the artwork arrives.</small></span>
            </label>
          </fieldset>
          {checkoutMutation.isError && (
            <p className="checkout-error" role="alert">
              {apiErrorMessage(checkoutMutation.error, 'The order could not be placed.')}
            </p>
          )}
          <button className="checkout-submit" type="submit" disabled={checkoutMutation.isPending}>
            {checkoutMutation.isPending ? 'Placing order…' : `Place order · ${formatPrice(total)}`}
          </button>
        </form>
        <aside className="checkout-summary">
          <h2>Order summary</h2>
          <ol>
            {cart.items.map((item) => (
              <li key={item.id}>
                {item.thumbnailUrl && <img src={item.thumbnailUrl} alt="" />}
                <div><strong>{item.title}</strong><span>{item.medium}</span></div>
                <b>{formatPrice(item.price)}</b>
              </li>
            ))}
          </ol>
          <dl>
            <div><dt>Subtotal</dt><dd>{formatPrice(cart.subtotal)}</dd></div>
            <div><dt>Shipping</dt><dd>{formatPrice(shipping)}</dd></div>
            <div><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
          </dl>
        </aside>
      </div>
    </section>
  );
}
