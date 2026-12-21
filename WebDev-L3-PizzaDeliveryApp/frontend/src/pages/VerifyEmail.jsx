import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import Spinner from '../components/Spinner';

export default function VerifyEmail() {
  const { token } = useParams();
  const [state, setState] = useState({ status: 'loading', message: '' });
  const called = useRef(false); // StrictMode runs effects twice in dev; the token is single-use

  useEffect(() => {
    if (called.current) return;
    called.current = true;
    api
      .post('/auth/verify-email', { token })
      .then((r) => setState({ status: 'ok', message: r.data.message }))
      .catch((e) => setState({ status: 'error', message: errMsg(e) }));
  }, [token]);

  if (state.status === 'loading') return <Spinner label="Verifying your email" />;
  return (
    <div className="card narrow">
      <h1>{state.status === 'ok' ? 'Email verified' : 'Verification failed'}</h1>
      <div className={`alert ${state.status === 'ok' ? 'success' : 'error'}`}>{state.message}</div>
      <Link to={state.status === 'ok' ? '/login' : '/register'} className="btn">
        {state.status === 'ok' ? 'Log in' : 'Back to sign up'}
      </Link>
    </div>
  );
}
