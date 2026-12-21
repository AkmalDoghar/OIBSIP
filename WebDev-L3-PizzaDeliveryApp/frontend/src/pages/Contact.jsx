import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Contact() {
  const { user } = useAuth();

  const [storeInfo, setStoreInfo] = useState({
    storeName: 'Ovenly Artisan Pizzeria',
    supportEmail: 'support@ovenlypizza.com',
    supportPhone: '+92 300 1234567',
    storeAddress: '42 Wood-Fired Lane, Gourmet District',
    avgDeliveryMinutes: 30,
  });

  const [contactForm, setContactForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    subject: 'Order & Delivery Inquiry',
    message: '',
  });
  const [contactBusy, setContactBusy] = useState(false);
  const [contactMsg, setContactMsg] = useState('');
  const [contactErr, setContactErr] = useState('');

  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');
  const [reviewErr, setReviewErr] = useState('');
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    api.get('/store/info').then((r) => setStoreInfo(r.data.data)).catch(() => {});
    api.get('/reviews').then((r) => setReviews(r.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setContactForm((f) => ({
        ...f,
        name: f.name || user.name || '',
        email: f.email || user.email || '',
      }));
    }
  }, [user]);

  const submitContact = async (e) => {
    e.preventDefault();
    setContactErr('');
    setContactMsg('');
    setContactBusy(true);
    try {
      const { data } = await api.post('/contact', contactForm);
      setContactMsg(data.message || 'Message delivered to Ovenly Admin inbox!');
      setContactForm((f) => ({ ...f, subject: 'Order & Delivery Inquiry', message: '' }));
    } catch (err) {
      setContactErr(errMsg(err));
    } finally {
      setContactBusy(false);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewErr('');
    setReviewMsg('');
    setReviewBusy(true);
    try {
      const { data } = await api.post('/reviews', { rating, comment: reviewComment });
      setReviewMsg(data.message || 'Review published!');
      setReviewComment('');
      setReviews((prev) => [data.data, ...prev]);
    } catch (err) {
      setReviewErr(errMsg(err));
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">CUSTOMER CARE &amp; REVIEWS</span>
          <h1>Contact {storeInfo.storeName} &amp; Share Feedback</h1>
          <p className="muted">
            Send a direct message to our Admin Support Inbox or publish a verified pizza review for our community.
          </p>
        </div>
      </section>

      <div className="checkout-grid">
        {/* 1. Direct Contact Message -> Saved in MongoDB for Admin Inbox */}
        <form className="card" onSubmit={submitContact}>
          <span className="section-kicker">DIRECT TO ADMIN INBOX</span>
          <h2>Send a Support Message</h2>
          {contactErr && <div className="alert error" role="alert">{contactErr}</div>}
          {contactMsg && <div className="alert success" role="status">{contactMsg}</div>}

          <div className="form-two-col">
            <div className="field">
              <label htmlFor="cName">Your Name</label>
              <input
                id="cName"
                type="text"
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="cEmail">Email Address</label>
              <input
                id="cEmail"
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="cSubject">Topic / Subject</label>
            <select
              id="cSubject"
              className="menu-search"
              value={contactForm.subject}
              onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
            >
              <option value="Order & Delivery Inquiry">Order &amp; Delivery Inquiry</option>
              <option value="Catering & Party Orders">Catering &amp; Party Orders</option>
              <option value="Custom Ingredients / Allergens">Custom Ingredients / Allergens</option>
              <option value="Feedback & Suggestions">Feedback &amp; Suggestions</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="cMsg">Message</label>
            <textarea
              id="cMsg"
              rows="4"
              className="text-area-field"
              placeholder="Write your message for the Ovenly admin & kitchen team..."
              value={contactForm.message}
              onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
              required
            />
          </div>

          <button type="submit" className="btn btn-full" disabled={contactBusy}>
            {contactBusy ? 'Sending to Admin Inbox…' : 'Send Message to Support →'}
          </button>
        </form>

        {/* 2. Live Store Info & Socials */}
        <aside className="card">
          <span className="section-kicker">STORE &amp; SOCIALS</span>
          <h2>Kitchen &amp; Contact Info</h2>
          <div className="sandbox-details">
            <div><span>Kitchen</span><strong>{storeInfo.storeName}</strong></div>
            <div><span>Address</span><strong>{storeInfo.storeAddress}</strong></div>
            <div><span>Phone</span><strong>{storeInfo.supportPhone}</strong></div>
            <div><span>Support Email</span><strong>{storeInfo.supportEmail}</strong></div>
            <div><span>Facebook / IG</span><strong>@ovenlypizza</strong></div>
            <div><span>Open Daily</span><strong>11:00 AM – 11:30 PM</strong></div>
          </div>
          <p className="muted small">
            Average stone-oven bake + delivery time is ~{storeInfo.avgDeliveryMinutes} minutes across all metro zones.
          </p>
        </aside>
      </div>

      {/* 3. Customer Review Submission + Live Reviews */}
      <section id="review" className="category-section-band band-gold">
        <div className="band-header">
          <div>
            <span className="section-kicker">CUSTOMER REVIEWS</span>
            <h2>Rate Your Ovenly Experience</h2>
          </div>
          <span className="band-count">{reviews.length} published</span>
        </div>

        <div className="checkout-grid">
          <div className="card">
            <h3>Write a Review</h3>
            {reviewErr && <div className="alert error" role="alert">{reviewErr}</div>}
            {reviewMsg && <div className="alert success" role="status">{reviewMsg}</div>}

            {user ? (
              <form onSubmit={submitReview}>
                <div className="field">
                  <label>Your Rating</label>
                  <div className="star-picker" role="radiogroup" aria-label="Star rating">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`star-btn ${rating >= star ? 'lit' : ''}`}
                        onClick={() => setRating(star)}
                        aria-label={`${star} star${star > 1 ? 's' : ''}`}
                      >
                        ★
                      </button>
                    ))}
                    <span className="muted small">({rating} / 5)</span>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="contactRevComment">Review Comment</label>
                  <textarea
                    id="contactRevComment"
                    rows="3"
                    className="text-area-field"
                    placeholder="Share how the crust, toppings, and delivery tasted..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-full" disabled={reviewBusy}>
                  {reviewBusy ? 'Publishing Review…' : 'Publish Review ★'}
                </button>
              </form>
            ) : (
              <div className="empty">
                <p>Log in with your customer account to post a verified star rating &amp; review.</p>
                <div className="row center-row">
                  <Link to="/login" className="btn">Log in to Review →</Link>
                  <Link to="/register" className="btn btn-ghost">Create Account</Link>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3>Recent Community Reviews</h3>
            {reviews.length === 0 ? (
              <p className="empty">Be the first customer to review Ovenly!</p>
            ) : (
              <div className="review-feed-list">
                {reviews.slice(0, 4).map((rev) => (
                  <article className="bento-coupon-row" key={rev._id}>
                    <div style={{ display: 'grid', gap: '3px' }}>
                      <div className="review-stars">{'★'.repeat(Math.max(1, Math.min(5, rev.rating || 5)))}</div>
                      <p className="small" style={{ margin: 0 }}>&ldquo;{rev.comment}&rdquo;</p>
                      <span className="muted small">— {rev.user?.name || 'Verified Customer'}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
