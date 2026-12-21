import { useEffect, useMemo, useState } from 'react';
import api, { errMsg } from '../../services/api';
import SearchToolbar from '../../components/SearchToolbar';
import Spinner from '../../components/Spinner';

export default function AdminReviews() {
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [reviews, setReviews] = useState(null);
  const [messages, setMessages] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState('');
  const [noteDrafts, setNoteDrafts] = useState({});

  const loadAll = async () => {
    try {
      const [revRes, msgRes] = await Promise.all([
        api.get('/admin/reviews'),
        api.get('/admin/messages'),
      ]);
      setReviews(revRes.data.data || []);
      const msgList = msgRes.data.data?.messages || [];
      setMessages(msgList);
      setUnreadCount(msgRes.data.data?.unreadCount || 0);
      const drafts = {};
      msgList.forEach((m) => {
        drafts[m._id] = m.adminNote || '';
      });
      setNoteDrafts(drafts);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleFeatured = async (id, current) => {
    try {
      const { data } = await api.patch(`/admin/reviews/${id}`, { isFeatured: !current });
      setReviews((prev) => prev.map((r) => (r._id === id ? data.data : r)));
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const removeReview = async (id) => {
    try {
      await api.delete(`/admin/reviews/${id}`);
      setReviews((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const updateMessage = async (id, status) => {
    try {
      const { data } = await api.patch(`/admin/messages/${id}`, {
        status,
        adminNote: noteDrafts[id] ?? '',
      });
      setMessages((prev) => {
        const next = prev.map((m) => (m._id === id ? data.data : m));
        setUnreadCount(next.filter((m) => m.status === 'Unread').length);
        return next;
      });
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const removeMessage = async (id) => {
    try {
      await api.delete(`/admin/messages/${id}`);
      setMessages((prev) => {
        const next = prev.filter((m) => m._id !== id);
        setUnreadCount(next.filter((m) => m.status === 'Unread').length);
        return next;
      });
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const filteredMessages = useMemo(() => {
    if (!messages) return [];
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, search]);

  const filteredReviews = useMemo(() => {
    if (!reviews) return [];
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (!q) return true;
      return (
        (r.user?.name || '').toLowerCase().includes(q) ||
        (r.user?.email || '').toLowerCase().includes(q) ||
        (r.comment || '').toLowerCase().includes(q)
      );
    });
  }, [reviews, search]);

  if (!reviews || !messages) {
    return error ? <div className="alert error">{error}</div> : <Spinner label="Loading customer inbox & reviews" />;
  }

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">CUSTOMER COMMUNICATION</span>
          <h1>Reviews &amp; Contact Inbox</h1>
          <p className="muted">
            Read customer inquiries submitted on Contact Us and moderate verified pizza reviews.
          </p>
        </div>

        <div className="bento-filter-tabs" role="tablist">
          <button type="button" className={`bento-tab ${tab === 'all' ? 'active' : ''}`} onClick={() => setTab('all')}>
            All ({messages.length + reviews.length})
          </button>
          <button type="button" className={`bento-tab ${tab === 'messages' ? 'active' : ''}`} onClick={() => setTab('messages')}>
            Contact Inbox ({unreadCount} unread)
          </button>
          <button type="button" className={`bento-tab ${tab === 'reviews' ? 'active' : ''}`} onClick={() => setTab('reviews')}>
            Reviews ({reviews.length})
          </button>
        </div>
      </section>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search messages or reviews by customer name, email, subject, or comment..."
        countLabel={`${filteredMessages.length} msgs · ${filteredReviews.length} reviews`}
      />

      {error && <div className="alert error" role="alert">{error}</div>}

      {/* Contact Messages Inbox */}
      {(tab === 'all' || tab === 'messages') && (
        <section className="category-section-band band-ember">
          <div className="band-header">
            <div>
              <span className="section-kicker">CONTACT FORM SUBMISSIONS</span>
              <h2>Customer Inbox ({filteredMessages.length})</h2>
            </div>
            {unreadCount > 0 && <span className="badge">{unreadCount} Unread</span>}
          </div>

          {filteredMessages.length === 0 ? (
            <p className="empty">No matching contact messages found.</p>
          ) : (
            <div className="inbox-list mobile-scroll-box">
              {filteredMessages.map((m) => (
                <article className={`card inbox-card ${m.status === 'Unread' ? 'is-unread' : ''}`} key={m._id}>
                  <div className="band-header">
                    <div>
                      <strong>{m.subject}</strong>
                      <div className="muted small">
                        From <strong>{m.name}</strong> ({m.email}) &bull; {new Date(m.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <span className={`crust-badge status-${m.status.toLowerCase()}`}>{m.status}</span>
                  </div>

                  <p className="inbox-body">{m.message}</p>

                  <div className="inbox-controls">
                    <input
                      type="text"
                      className="menu-search"
                      placeholder="Internal admin note / reply log..."
                      value={noteDrafts[m._id] ?? ''}
                      onChange={(e) => setNoteDrafts((d) => ({ ...d, [m._id]: e.target.value }))}
                    />
                    <div className="row">
                      <button type="button" className="btn btn-small" onClick={() => updateMessage(m._id, 'Replied')}>
                        Mark Replied
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm-card" onClick={() => updateMessage(m._id, 'Resolved')}>
                        Resolve
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm-card" onClick={() => removeMessage(m._id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Customer Reviews */}
      {(tab === 'all' || tab === 'reviews') && (
        <section className="category-section-band band-basil">
          <div className="band-header">
            <div>
              <span className="section-kicker">VERIFIED RATINGS</span>
              <h2>Customer Reviews ({filteredReviews.length})</h2>
            </div>
          </div>

          {filteredReviews.length === 0 ? (
            <p className="empty">No matching customer reviews found.</p>
          ) : (
            <div className="grid grid-3-4 mobile-scroll-box">
              {filteredReviews.map((r) => (
                <article className="card" key={r._id}>
                  <div className="row">
                    <div>
                      <strong>{r.user?.name || 'Customer'}</strong>
                      <div className="muted small">{r.user?.email || ''}</div>
                    </div>
                    <span className="crust-badge">{'★'.repeat(r.rating)}</span>
                  </div>
                  <p className="muted" style={{ marginTop: '0.6rem' }}>{r.comment}</p>
                  <div className="row">
                    <span className="muted small">{new Date(r.createdAt).toLocaleDateString()}</span>
                    <div className="row">
                      <button
                        type="button"
                        className="btn btn-small"
                        onClick={() => toggleFeatured(r._id, r.isFeatured)}
                      >
                        {r.isFeatured ? 'Featured ✓' : 'Hidden'}
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm-card" onClick={() => removeReview(r._id)}>
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
