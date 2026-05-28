import React, { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import './Auth.css';

const RULES = [
  { id: 'length',    label: 'Au moins 8 caracteres',          test: p => p.length >= 8 },
  { id: 'upper',     label: 'Au moins une majuscule (A-Z)',    test: p => /[A-Z]/.test(p) },
  { id: 'lower',     label: 'Au moins une minuscule (a-z)',    test: p => /[a-z]/.test(p) },
  { id: 'digit',     label: 'Au moins un chiffre (0-9)',       test: p => /[0-9]/.test(p) },
  { id: 'special',   label: 'Au moins un caractere special',   test: p => /[!@#$%&*()[\]{};:'",.<>?\\\/\-_+=`~]/.test(p) },
];

const strength = (p) => RULES.filter(r => r.test(p)).length;

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const score = strength(password);
  const allValid = score === RULES.length;
  const matches = password === confirm && confirm.length > 0;
  const canSubmit = allValid && matches && !loading;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    try {
      await axios.post(`/api/auth/reset-password/${token}`, { password });
      setSuccess(true);
      toast.success('Mot de passe reinitialise !');
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lien invalide ou expire. Demandez un nouveau lien.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Lien invalide ── */
  if (!token) {
    return (
      <div className="fp-page">
        <div className="fp-card">
          <div className="fp-brand">
            <div className="fp-brand-icon">❌</div>
            <h1>Lien invalide</h1>
          </div>
          <p className="fp-desc">Ce lien de reinitialisation est invalide ou a expire.</p>
          <Link to="/forgot-password" className="fp-btn-primary">Demander un nouveau lien</Link>
          <Link to="/login" className="fp-back-link">← Retour a la connexion</Link>
        </div>
      </div>
    );
  }

  /* ── Succes ── */
  if (success) {
    return (
      <div className="fp-page">
        <div className="fp-card">
          <div className="fp-success">
            <div className="fp-success-icon">✅</div>
            <h2>Mot de passe modifie !</h2>
            <p className="fp-success-sub">
              Votre mot de passe a ete reinitialise avec succes.
              Vous allez etre redirige vers la connexion...
            </p>
            <Link to="/login" className="fp-btn-primary">Se connecter</Link>
          </div>
        </div>
      </div>
    );
  }

  const strengthLabel = ['', 'Tres faible', 'Faible', 'Moyen', 'Fort', 'Tres fort'][score];
  const strengthColor = ['', '#ef4444', '#f97316', '#eab308', '#22c55e', '#16a34a'][score];

  return (
    <div className="fp-page">
      <div className="fp-card">
        <div className="fp-brand">
          <div className="fp-brand-icon">🔑</div>
          <h1>Nouveau mot de passe</h1>
        </div>

        <p className="fp-desc">Choisissez un mot de passe securise pour votre compte.</p>

        <form onSubmit={handleSubmit} className="fp-form">
          {/* Mot de passe */}
          <div className="fp-field">
            <label>Nouveau mot de passe</label>
            <div className="fp-input-wrap">
              <span className="fp-input-icon">🔒</span>
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Votre nouveau mot de passe"
                required
                autoComplete="new-password"
                autoFocus
              />
              <button type="button" className="fp-toggle-pass" onClick={() => setShowPass(v => !v)}>
                {showPass ? '🙈' : '👁️'}
              </button>
            </div>

            {/* Jauge de force */}
            {password.length > 0 && (
              <div className="fp-strength">
                <div className="fp-strength-bar">
                  {[1,2,3,4,5].map(i => (
                    <div
                      key={i}
                      className="fp-strength-seg"
                      style={{ background: i <= score ? strengthColor : '#e2e8f0' }}
                    />
                  ))}
                </div>
                <span className="fp-strength-label" style={{ color: strengthColor }}>{strengthLabel}</span>
              </div>
            )}

            {/* Regles */}
            <ul className="fp-rules">
              {RULES.map(r => (
                <li key={r.id} className={r.test(password) ? 'valid' : ''}>
                  <span className="fp-rule-icon">{r.test(password) ? '✓' : '○'}</span>
                  {r.label}
                </li>
              ))}
            </ul>
          </div>

          {/* Confirmation */}
          <div className="fp-field">
            <label>Confirmer le mot de passe</label>
            <div className="fp-input-wrap">
              <span className="fp-input-icon">🔒</span>
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                placeholder="Repetez le mot de passe"
                required
                autoComplete="new-password"
              />
              <button type="button" className="fp-toggle-pass" onClick={() => setShowConfirm(v => !v)}>
                {showConfirm ? '🙈' : '👁️'}
              </button>
            </div>
            {confirm.length > 0 && (
              <p className={`fp-match-msg ${matches ? 'ok' : 'err'}`}>
                {matches ? '✓ Les mots de passe correspondent' : '✗ Les mots de passe ne correspondent pas'}
              </p>
            )}
          </div>

          <button type="submit" className="fp-btn-primary" disabled={!canSubmit}>
            {loading ? (
              <span className="fp-btn-loading"><span className="fp-spinner" /> Reinitialisation...</span>
            ) : (
              'Reinitialiser le mot de passe'
            )}
          </button>
        </form>

        <Link to="/login" className="fp-back-link">← Retour a la connexion</Link>
      </div>
    </div>
  );
};

export default ResetPassword;
