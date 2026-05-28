import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import './Auth.css';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [resetUrl, setResetUrl] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);

    try {
      const res = await axios.post('/api/auth/forgot-password', { email: email.trim() });
      setSent(true);
      if (res.data.previewUrl) setPreviewUrl(res.data.previewUrl);
      if (res.data.resetUrl) setResetUrl(res.data.resetUrl);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur lors de l\'envoi. Veuillez reessayer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fp-page">
      <div className="fp-card">
        {/* Logo / titre */}
        <div className="fp-brand">
          <div className="fp-brand-icon">🔐</div>
          <h1>Mot de passe oublie</h1>
        </div>

        {sent ? (
          /* ── Etat succes ── */
          <div className="fp-success">
            <div className="fp-success-icon">✉️</div>
            <h2>Email envoye !</h2>

            {(previewUrl || resetUrl) ? (
              <>
                <p className="fp-success-sub">
                  <strong>Mode developpement</strong> — aucun email reel envoye (SMTP non configure).
                  Utilisez le lien ci-dessous pour reinitialiser votre mot de passe :
                </p>
                {previewUrl && (
                  <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="fp-preview-link">
                    Voir l'email (Ethereal) →
                  </a>
                )}
                {resetUrl && (
                  <a href={resetUrl} className="fp-preview-link">
                    Reinitialiser mon mot de passe →
                  </a>
                )}
              </>
            ) : (
              <p className="fp-success-sub">
                Si un compte existe avec l'adresse <strong>{email}</strong>,
                vous recevrez dans quelques minutes un lien pour reinitialiser votre mot de passe.
                <br /><br />
                Pensez a verifier vos <span className="fp-spam-hint">spams / courriers indesirables</span>.
              </p>
            )}

            <div className="fp-success-actions">
              <Link to="/login" className="fp-btn-primary">Retour a la connexion</Link>
              <button
                className="fp-btn-ghost"
                onClick={() => { setSent(false); setPreviewUrl(null); setResetUrl(null); setEmail(''); }}
              >
                Renvoyer un email
              </button>
            </div>
          </div>
        ) : (
          /* ── Formulaire ── */
          <>
            <p className="fp-desc">
              Entrez votre adresse email et nous vous enverrons un lien pour creer un nouveau mot de passe.
            </p>

            <form onSubmit={handleSubmit} className="fp-form">
              <div className="fp-field">
                <label htmlFor="fp-email">Adresse email</label>
                <div className="fp-input-wrap">
                  <span className="fp-input-icon">📧</span>
                  <input
                    id="fp-email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="votre@email.com"
                    required
                    autoFocus
                    autoComplete="email"
                  />
                </div>
              </div>

              <button type="submit" className="fp-btn-primary" disabled={loading || !email.trim()}>
                {loading ? (
                  <span className="fp-btn-loading">
                    <span className="fp-spinner" /> Envoi en cours...
                  </span>
                ) : (
                  'Envoyer le lien'
                )}
              </button>
            </form>

            <Link to="/login" className="fp-back-link">← Retour a la connexion</Link>
          </>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
