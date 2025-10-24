import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { requestPasswordReset } from '../store/auth';

export default function ForgotPasswordPage() {
  const dispatch = useDispatch();
  const { loading, error } = useSelector(s => s.auth);
  const [email, setEmail] = React.useState('');
  const [sent, setSent] = React.useState(false);

  const onSubmit = (e) => {
    e.preventDefault();
    if (!email) return;
    dispatch(requestPasswordReset(email)).then(() => {
      setSent(true);
    });
  };

  return (
    <section style={{ padding: 16, maxWidth: 420 }}>
      <h2>Reset password</h2>
      {sent ? (
        <p>If such an email exists, we have sent a message with instructions</p>
      ) : (
        <form onSubmit={onSubmit} style={{ display: 'grid', gap: 8 }}>
          <input
            type="email"
            placeholder="Your email"
            value={email}
            onChange={(e)=>setEmail(e.target.value)}
            required
          />
          <button type="submit" disabled={loading || !email}>Send the link</button>
          {error && <div style={{ color: 'red' }}>{error}</div>}
        </form>
      )}
    </section>
  );
}
