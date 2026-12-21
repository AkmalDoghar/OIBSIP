import { useEffect, useMemo, useState } from 'react';
import api, { errMsg, rupees } from '../../services/api';
import SearchToolbar from '../../components/SearchToolbar';
import Spinner from '../../components/Spinner';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/customers').then((r) => setCustomers(r.data.data)).catch((e) => setError(errMsg(e)));
  }, []);

  const filtered = useMemo(() => {
    if (!customers) return [];
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.isVerified ? 'verified' : 'pending').includes(q)
      );
    });
  }, [customers, search]);

  if (!customers) return error ? <div className="alert error">{error}</div> : <Spinner label="Loading customers" />;

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">CUSTOMER DIRECTORY</span>
          <h1>Registered Customers ({customers.length})</h1>
        </div>
      </section>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search customer by name, email or status..."
        countLabel={`${filtered.length} showing`}
      />

      {filtered.length === 0 ? (
        <p className="empty">No matching customers found.</p>
      ) : (
        <div className="table-wrap mobile-scroll-box">
          <table className="data mobile-cards">
            <thead>
              <tr><th>Customer</th><th>Email</th><th>Status</th><th>Orders</th><th>Total Spent</th><th>Joined</th></tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c._id}>
                  <td data-label="Customer"><strong>{c.name}</strong></td>
                  <td data-label="Email" className="small">{c.email}</td>
                  <td data-label="Status"><span className="crust-badge">{c.isVerified ? 'Verified' : 'Pending'}</span></td>
                  <td data-label="Orders">{c.orderCount}</td>
                  <td data-label="Total Spent">{rupees(c.totalSpent)}</td>
                  <td data-label="Joined" className="small muted">{new Date(c.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
