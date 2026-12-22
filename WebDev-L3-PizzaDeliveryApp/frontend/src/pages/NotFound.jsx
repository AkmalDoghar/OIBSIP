import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { user } = useAuth();
  const homePath = user?.role === 'admin' ? '/admin/dashboard' : '/';

  return (
    <section className="card narrow center-card" aria-labelledby="not-found-title">
      <span className="section-kicker">404 · PAGE NOT FOUND</span>
      <h1 id="not-found-title">Looks like this page took a wrong turn.</h1>
      <p className="muted">
        We couldn&apos;t find that address. Head back and we&apos;ll help you find something tasty.
      </p>
      <div className="row center-row">
        <Link to={homePath} className="btn">
          {user?.role === 'admin' ? 'Admin Dashboard' : 'Back to Home'}
        </Link>
        <Link to="/order" className="btn btn-ghost">Browse Menu</Link>
      </div>
    </section>
  );
}
