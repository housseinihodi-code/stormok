import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import './Auth.css';

const PASSWORD_RULES = [
  { id: 'length', label: 'Au moins 8 caractères', test: (p) => p && p.length >= 8 },
  { id: 'uppercase', label: 'Majuscule', test: (p) => /[A-Z]/.test(p || '') },
  { id: 'lowercase', label: 'Minuscule', test: (p) => /[a-z]/.test(p || '') },
  { id: 'digit', label: 'Chiffre', test: (p) => /[0-9]/.test(p || '') },
];

const RegisterParent = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { login } = useAuth();

  const [invitation, setInvitation] = useState(null);
  const [loadingInvitation, setLoadingInvitation] = useState(true);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    gdpr_consent: false,
    parental_consent: false,
  });

  const [loading, setLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    if (!token) {
      setLoadingInvitation(false);
      return;
    }

    axios.get(`/api/auth/invitation/${token}`)
      .then(res => {
        if (res.data.valid) {
          setInvitation(res.data);
          setFormData(prev => ({
            ...prev,
            email: res.data.guardian_email || ''
          }));
        } else {
          setInvitation({ valid: false });
        }
      })
      .catch(() => setInvitation({ valid: false }))
      .finally(() => setLoadingInvitation(false));
  }, [token]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const isPasswordValid = (p) => PASSWORD_RULES.every(r => r.test(p));

  const handleSubmit = async (e) => {
    e.preventDefault();

    console.log("SUBMIT 🚀", formData);

    if (!invitation?.valid) {
      return toast.error("Lien invalide");
    }

    if (!isPasswordValid(formData.password)) {
      return setPasswordError("Mot de passe invalide");
    }

    if (formData.password !== formData.confirmPassword) {
      return setPasswordError("Mots de passe différents");
    }

    if (!formData.gdpr_consent || !formData.parental_consent) {
      return toast.error("Veuillez accepter les conditions");
    }

    try {
      setLoading(true);

      await axios.post('/api/auth/register-parent', {
        token,
        email: formData.email,
        password: formData.password,
        gdpr_consent: formData.gdpr_consent,
        parental_consent: formData.parental_consent
      });

      toast.success("Compte créé");

      const result = await login(formData.email, formData.password);

      if (result.success) navigate('/guardian');
      else navigate('/login');

    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Erreur");
    } finally {
      setLoading(false);
    }
  };

  if (loadingInvitation) return <p>Chargement...</p>;

  return (
    <>
      <Navbar />
      <div className="auth-container">
        <div className="auth-card scrollable">

          <h2>Créer compte parent</h2>

          <form onSubmit={handleSubmit} className="form-flex">

            <input type="email" name="email" value={formData.email} onChange={handleChange} readOnly />

            <input type="password" name="password" placeholder="Mot de passe"
              value={formData.password} onChange={handleChange} />

            <input type="password" name="confirmPassword" placeholder="Confirmer"
              value={formData.confirmPassword} onChange={handleChange} />

            {passwordError && <p className="error">{passwordError}</p>}

            <label>
              <input type="checkbox" name="gdpr_consent" onChange={handleChange} />
              Accepter conditions
            </label>

            <label>
              <input type="checkbox" name="parental_consent" onChange={handleChange} />
              Consentement parental
            </label>

            <button type="submit" disabled={loading}>
              {loading ? "..." : "Créer compte"}
            </button>

          </form>
        </div>
      </div>
    </>
  );
};

export default RegisterParent;