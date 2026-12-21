import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg, rupees } from '../services/api';
import OrderTracker from '../components/OrderTracker';
import Spinner from '../components/Spinner';

export default function OrderSuccess() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/orders/${orderId}`).then((r) => setOrder(r.data.data)).catch((e) => setError(errMsg(e)));
  }, [orderId]);

  if (error) return <div className="alert error" role="alert">{error}</div>;
  if (!order) return <Spinner label="Loading your order" />;

  const summaryText = Array.isArray(order.cartItems) && order.cartItems.length > 0
    ? order.cartItems.map((c) => `${c.quantity}× ${c.name}`).join(', ')
    : [order.items.base.name, order.items.sauce.name, order.items.cheese.name].join(' · ');

  return (
    <div className="card narrow">
      <span className="section-kicker">ORDER STATUS</span>
      <h1>{order.paymentStatus === 'Paid' ? 'Order Confirmed!' : 'Payment not confirmed'}</h1>
      <p>
        <strong>Order #{order._id.slice(-6)}</strong> · {rupees(order.totalPrice)}
      </p>
      <p className="muted small">{summaryText}</p>
      {order.paymentStatus === 'Paid' ? (
        <>
          <OrderTracker status={order.status} />
          <p className="muted">We update this status live on your dashboard.</p>
        </>
      ) : (
        <div className="alert error">We could not confirm the payment for this order.</div>
      )}
      <div className="row">
        <Link to="/dashboard" className="btn">Track on Dashboard</Link>
        <Link to="/order" className="btn btn-ghost">Order More</Link>
      </div>
    </div>
  );
}
