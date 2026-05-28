import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import './Login.css';

const DEFAULT_ADMIN_EMAIL = process.env.REACT_APP_ADMIN_EMAIL || '';
const DEFAULT_ADMIN_PASSWORD = process.env.REACT_APP_ADMIN_PASSWORD || '';

const Login = () => {
  const [email, setEmail] = useState(DEFAULT_ADMIN_EMAIL);
  const [password, setPassword] = useState(DEFAULT_ADMIN_PASSWORD);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const { login, isAuthenticated, loading } = useAdminAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="admin-login-container" style={{ justifyContent: 'center' }}>
        <p>Chargement...</p>
      </div>
    );
  }
  if (isAuthenticated) {
    navigate('/', { replace: true });
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSubmitting(true);
    try {
      const result = await login(email, password);
      if (result.success) {
        navigate('/', { replace: true });
      } else {
        setErrorMessage(result.error || 'Email ou mot de passe incorrect');
      }
    } catch (error) {
      console.error('Login error:', error);
      setErrorMessage('Erreur de connexion. Vérifiez vos identifiants.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-container">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <div className="admin-logo">⚡</div>
          <h1>Back Office Administrateur</h1>
          <p>Espace de gestion réservé aux administrateurs</p>
        </div>

        {errorMessage && <div className="admin-login-error">{errorMessage}</div>}

        <form onSubmit={handleSubmit} className="admin-login-form">
          <div className="form-group">
            <label>Email administrateur</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            className="btn-admin-login"
            disabled={submitting}
          >
            {submitting ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <div className="admin-login-footer">
          <p className="security-note">🔒 Connexion sécurisée - Accès restreint</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
