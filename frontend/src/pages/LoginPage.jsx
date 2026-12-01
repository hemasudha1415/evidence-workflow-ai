
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, logout } from "../services/api/authService.js";
import { useRole, ROLES } from '../context/RoleContext.jsx';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setRole, setUser } = useRole();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      logout();

      const user = await login(username, password);
      const backendRole = String(user.role || '').toUpperCase();

      if (backendRole === 'ADMIN') {
        setRole(ROLES.ADMINISTRATOR);
      } else if (backendRole === 'INVESTIGATOR') {
        setRole(ROLES.INVESTIGATOR);
      } else if (backendRole === 'USER' || backendRole === 'FORENSIC_USER') {
        setRole(ROLES.FORENSIC_USER);
      } else {
        logout();
        throw new Error('This account has an unrecognized role.');
      }
      
      setUser(user);
      localStorage.setItem('evidence_workflow_role', backendRole);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={styles.page}>
      <section style={styles.card}>
        <div style={styles.logo}>EW</div>

        <h1 style={styles.title}>Evidence Workflow AI</h1>
        <p style={styles.subtitle}>
          Missing Evidence &amp; Workflow Gap Detection System
        </p>

        <h2 style={styles.heading}>Welcome back</h2>
        <p style={styles.help}>Sign in with your registered account.</p>

        <form onSubmit={handleLogin}>
          <label style={styles.label} htmlFor="username">Username</label>
          <input
            id="username"
            style={styles.input}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your username"
            autoComplete="username"
            required
            minLength={3}
          />

          <label style={styles.label} htmlFor="password">Password</label>
          <input
            id="password"
            style={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />

          {error && (
            <p role="alert" style={styles.error}>{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={styles.button}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p style={styles.footer}>
          Secure access for authorized personnel
        </p>
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    background: '#eef2f7',
    fontFamily: 'Arial, sans-serif',
  },
  card: {
    width: '100%',
    maxWidth: 430,
    padding: 32,
    borderRadius: 16,
    background: '#ffffff',
    boxShadow: '0 12px 36px rgba(20, 35, 60, 0.12)',
  },
  logo: {
    width: 52,
    height: 52,
    display: 'grid',
    placeItems: 'center',
    borderRadius: 12,
    background: '#173b68',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: 20,
    marginBottom: 18,
  },
  title: { fontSize: 25, color: '#173b68', margin: '0 0 8px' },
  subtitle: { color: '#64748b', fontSize: 13, lineHeight: 1.6 },
  heading: { marginTop: 30, marginBottom: 8, color: '#172033' },
  help: { color: '#64748b', fontSize: 14, marginBottom: 22 },
  label: {
    display: 'block',
    margin: '16px 0 7px',
    fontSize: 14,
    fontWeight: 600,
    color: '#27364b',
  },
  input: {
    boxSizing: 'border-box',
    width: '100%',
    padding: 12,
    border: '1px solid #cbd5e1',
    borderRadius: 8,
    fontSize: 15,
  },
  button: {
    width: '100%',
    marginTop: 22,
    padding: 13,
    border: 0,
    borderRadius: 8,
    background: '#173b68',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: 15,
    cursor: 'pointer',
  },
  error: { color: '#b91c1c', fontSize: 13 },
  footer: {
    marginTop: 24,
    textAlign: 'center',
    color: '#64748b',
    fontSize: 12,
  },
};
