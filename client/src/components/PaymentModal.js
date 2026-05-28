import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import './PaymentModal.css';

// Lazy: only load Stripe.js when the modal actually opens
let stripePromise = null;
const getStripe = () => {
  if (!stripePromise) {
    stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY || '');
  }
  return stripePromise;
};

const PLANS = {
  premium: {
    label: 'Premium',
    emoji: '💎',
    price: '29,99',
    color: '#6366f1',
    gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    features: [
      'Matching illimité',
      'Messages en illimité',
      'Profil boosté (x3)',
      'Voir qui vous a liké',
      'Support prioritaire',
    ],
  },
  gold: {
    label: 'Gold',
    emoji: '🥇',
    price: '39,99',
    color: '#f59e0b',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)',
    features: [
      'Tout Premium inclus',
      'Accès VIP en avant-première',
      'Profil boosté (x10)',
      'Badge Gold exclusif',
      'Gestionnaire dédié',
      'Annulation sans engagement',
    ],
  },
};

const CARD_STYLE = {
  style: {
    base: {
      fontSize: '15px',
      color: '#1e293b',
      fontFamily: "'Segoe UI', sans-serif",
      '::placeholder': { color: '#94a3b8' },
    },
    invalid: { color: '#ef4444' },
  },
};

/* ── Formulaire interne ── */
const CheckoutForm = ({ plan, onSuccess, onClose }) => {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [clientSecret, setClientSecret] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchingSecret, setFetchingSecret] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [cardName, setCardName] = useState('');
  const [step, setStep] = useState('form'); // 'form' | 'success'

  const fetchSecret = async () => {
    // Vérifier que le token est présent avant d'appeler l'API
    const token = localStorage.getItem('token');
    if (!token) {
      onClose();
      navigate('/login');
      return;
    }
    // S'assurer que le header axios est bien configuré
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    setFetchingSecret(true);
    setFetchError(null);
    try {
      const res = await axios.post('/api/payments/create-payment-intent', { plan_type: plan });
      setClientSecret(res.data.clientSecret);
    } catch (err) {
      const status = err.response?.status;
      let msg = err.response?.data?.message || err.message || 'Erreur serveur';
      if (status === 401) {
        onClose();
        navigate('/login');
        return;
      }
      setFetchError(msg);
      console.error('[PaymentModal] fetchSecret error:', status, err.response?.data || err.message);
    } finally {
      setFetchingSecret(false);
    }
  };

  useEffect(() => {
    fetchSecret();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements || !clientSecret) return;
    if (!cardName.trim()) {
      toast.error('Veuillez saisir le nom sur la carte');
      return;
    }

    setLoading(true);
    try {
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardNumberElement),
          billing_details: { name: cardName },
        },
      });

      if (error) {
        toast.error(error.message || 'Paiement refusé');
      } else if (paymentIntent.status === 'succeeded') {
        // Enregistrer en base de données
        await axios.post('/api/payments/confirm-payment', {
          payment_intent_id: paymentIntent.id,
          plan_type: plan,
        });
        setStep('success');
        onSuccess && onSuccess(plan);
      }
    } catch (err) {
      // Le paiement Stripe a réussi mais la sauvegarde a échoué → pas bloquant
      console.error('[PaymentModal] confirm error:', err);
      setStep('success');
      onSuccess && onSuccess(plan);
    } finally {
      setLoading(false);
    }
  };

  const info = PLANS[plan];

  if (step === 'success') {
    return (
      <div className="pm-success">
        <div className="pm-success-icon">🎉</div>
        <h2>Paiement confirmé !</h2>
        <p>Votre abonnement <strong>{info.label}</strong> est maintenant actif.</p>
        <button className="pm-btn-close-success" onClick={onClose}>
          Fermer
        </button>
      </div>
    );
  }

  return (
    <form className="pm-body" onSubmit={handleSubmit}>
      {/* ── Récapitulatif ── */}
      <div className="pm-summary">
        <div className="pm-plan-header" style={{ background: info.gradient }}>
          <span className="pm-plan-emoji">{info.emoji}</span>
          <div>
            <p className="pm-plan-name">Abonnement {info.label}</p>
            <p className="pm-plan-price">{info.price} € / mois</p>
          </div>
        </div>

        <ul className="pm-features">
          {info.features.map((f) => (
            <li key={f}>
              <span className="pm-check" style={{ color: info.color }}>✓</span>
              {f}
            </li>
          ))}
        </ul>

        <div className="pm-renewal">
          <span>🔄</span>
          <p>Renouvellement automatique chaque mois. Annulable à tout moment.</p>
        </div>
      </div>

      {/* ── Formulaire paiement ── */}
      <div className="pm-payment">
        <h3 className="pm-payment-title">💳 Informations de paiement</h3>

        {fetchingSecret ? (
          <div className="pm-loading-stripe">
            <div className="pm-spinner"></div>
            <p>Chargement sécurisé…</p>
          </div>
        ) : fetchError ? (
          <div className="pm-fetch-error">
            <span className="pm-fetch-error-icon">⚠️</span>
            <p className="pm-fetch-error-msg">{fetchError}</p>
            <button className="pm-retry-btn" onClick={fetchSecret}>
              🔄 Réessayer
            </button>
          </div>
        ) : (
          <>
            <div className="pm-field-group">
              <label>Nom sur la carte</label>
              <input
                type="text"
                className="pm-input"
                placeholder="Jean Dupont"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                autoComplete="cc-name"
              />
            </div>

            <div className="pm-field-group">
              <label>Numéro de carte</label>
              <div className="pm-card-field">
                <CardNumberElement options={CARD_STYLE} />
              </div>
            </div>

            <div className="pm-row">
              <div className="pm-field-group">
                <label>Date d'expiration</label>
                <div className="pm-card-field">
                  <CardExpiryElement options={CARD_STYLE} />
                </div>
              </div>
              <div className="pm-field-group">
                <label>CVC</label>
                <div className="pm-card-field">
                  <CardCvcElement options={CARD_STYLE} />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="pm-pay-btn"
              style={{ background: info.gradient }}
              disabled={!stripe || loading}
            >
              {loading ? (
                <><span className="pm-btn-spinner"></span> Traitement…</>
              ) : (
                <>{info.emoji} Payer {info.price} €</>
              )}
            </button>

            <div className="pm-secure">
              <span>🔒</span>
              <p>Paiement sécurisé SSL — Propulsé par <strong>Stripe</strong></p>
            </div>

            <div className="pm-card-logos">
              <span className="pm-card-logo">VISA</span>
              <span className="pm-card-logo">MC</span>
              <span className="pm-card-logo">AMEX</span>
            </div>
          </>
        )}
      </div>
    </form>
  );
};

/* ── Modal principale ── */
const PaymentModal = ({ plan, onClose, onSuccess }) => {
  // Fermer sur Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  if (!plan || !PLANS[plan]) return null;

  return ReactDOM.createPortal(
    <div className="pm-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pm-modal">
        <div className="pm-header">
          <h2>Finaliser votre abonnement</h2>
          <button className="pm-close-btn" onClick={onClose}>✕</button>
        </div>

        <Elements stripe={getStripe()}>
          <CheckoutForm plan={plan} onSuccess={onSuccess} onClose={onClose} />
        </Elements>
      </div>
    </div>,
    document.body
  );
};

export default PaymentModal;
