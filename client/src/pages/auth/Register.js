import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/Navbar';
import stom from '../../assets/stom.PNG';
import baba from '../../assets/baba.jpg';
import oko from '../../assets/oko.jpg';
import mou from '../../assets/mou.jpg';
import './Auth.css';

const PASSWORD_RULES = [
  { id: 'length', label: 'Au moins 8 caracteres', test: (p) => p && p.length >= 8 },
  { id: 'uppercase', label: 'Au moins une majuscule (A-Z)', test: (p) => /[A-Z]/.test(p || '') },
  { id: 'lowercase', label: 'Au moins une minuscule (a-z)', test: (p) => /[a-z]/.test(p || '') },
  { id: 'digit', label: 'Au moins un chiffre (0-9)', test: (p) => /[0-9]/.test(p || '') },
  { id: 'special', label: 'Au moins un caractere special (!@#$%&*)', test: (p) => /[!@#$%&*()\[\]{};:'",.<>?\\\-_+=`~]/.test(p || '') },
];
const images = [stom, baba, oko, mou];

const isAtLeast18 = (dateStr) => {
  if (!dateStr) return false;
  const birth = new Date(dateStr);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 18;
};

const Register = () => {
  const [step, setStep] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showCguModal, setShowCguModal] = useState(false);
  const [formData, setFormData] = useState({
    gender: 'male',
    first_name: '',
    date_of_birth: '',
    email: '',
    password: '',
    password_confirm: '',
    guardian_name: '',
    guardian_email: '',
    guardian_phone: '',
    guardian_relationship: 'parent',
    gdpr_consent: false,
    cgu_accepted: false,
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [lockedGender, setLockedGender] = useState(null);
  const { register } = useAuth();
  const navigate = useNavigate();

  const isPasswordValid = (p) => PASSWORD_RULES.every((rule) => rule.test(p));
  const isEmailValid = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e || '');

  // Verrouille le genre dès qu'on quitte l'étape 1 pour éviter les changements accidentels sur mobile
  const isMale = (lockedGender || formData.gender) === 'male';
  const totalSteps = isMale ? 2 : 3;

  const isStepComplete = (s) => {
    if (s === 1) {
      return !!formData.first_name && !!formData.date_of_birth && isAtLeast18(formData.date_of_birth);
    }
    if (s === 2) {
      const credentialsOk = isEmailValid(formData.email) && isPasswordValid(formData.password) && formData.password === formData.password_confirm;
      if (isMale) return credentialsOk && formData.gdpr_consent && formData.cgu_accepted;
      return credentialsOk;
    }
    if (s === 3) {
      return !!formData.guardian_name && !!formData.guardian_email && formData.gdpr_consent && formData.cgu_accepted;
    }
    return false;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  // Auto-avance uniquement sur l'étape 2 (mot de passe) — pas sur l'étape 1
  // pour laisser l'utilisateur vérifier sa date de naissance avant de continuer
  useEffect(() => {
    if (step === 2 && step < totalSteps && isStepComplete(step)) {
      const timer = setTimeout(() => {
        setStep((prev) => Math.min(prev + 1, totalSteps));
      }, 600);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData, step]);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveImageIndex((prev) => (prev + 1) % images.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const prevStep = () => {
    const newStep = Math.max(step - 1, 1);
    if (newStep === 1) setLockedGender(null);
    setStep(newStep);
  };

  const nextStep = () => {
    if (step === 1) setLockedGender(formData.gender);
    setStep((prev) => Math.min(prev + 1, totalSteps));
  };

  const progressPercent = ((step - 1) / (totalSteps - 1)) * 100;

  const handleSubmit = async (e) => {
    e.preventDefault();

    setErrors({});

    let tempErrors = {};
    if (!isPasswordValid(formData.password)) tempErrors.password = 'Le mot de passe ne respecte pas les criteres.';
    if (formData.password !== formData.password_confirm) tempErrors.password_confirm = 'Les mots de passe ne correspondent pas.';
    if (!isAtLeast18(formData.date_of_birth)) tempErrors.date_of_birth = 'Vous devez avoir au moins 18 ans.';
    if (!formData.first_name) tempErrors.first_name = 'Le prenom est requis.';
    if (!isEmailValid(formData.email)) tempErrors.email = 'Adresse email invalide.';
    if (!isMale) {
      if (!formData.guardian_name) tempErrors.guardian_name = 'Le nom du tuteur est requis.';
      if (!formData.guardian_email) tempErrors.guardian_email = "L'email du tuteur est requis.";
    }
    if (!formData.gdpr_consent) tempErrors.gdpr_consent = 'Vous devez accepter le traitement des donnees.';
    if (!formData.cgu_accepted) tempErrors.cgu_accepted = 'Vous devez accepter les conditions generales d\'utilisation.';

    if (Object.keys(tempErrors).length > 0) {
      setErrors(tempErrors);
      return;
    }

    setLoading(true);
    try {
      const result = await register(formData);
      if (result.success) {
        navigate('/user/profile');
      } else {
        setErrors({ submit: result.error || "Erreur lors de l'inscription" });
      }
    } catch (error) {
      console.error('Erreur serveur :', error);
      setErrors({ submit: 'Erreur serveur' });
    }
    setLoading(false);
  };

  const stepLabels = isMale
    ? [{ s: 1, label: 'Profil' }, { s: 2, label: 'Compte' }]
    : [{ s: 1, label: 'Profil' }, { s: 2, label: 'Compte' }, { s: 3, label: 'Tuteur' }];

  return (
    <>
      <Navbar />

      {showCguModal && (
        <div className="cgu-modal-overlay" onClick={() => setShowCguModal(false)}>
          <div className="cgu-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cgu-modal-header">
              <h2>Conditions Generales d'Utilisation</h2>
              <button className="cgu-modal-close" onClick={() => setShowCguModal(false)} aria-label="Fermer">✕</button>
            </div>
            <div className="cgu-modal-body">
              <h3>1. Objet</h3>
              <p>Les presentes CGU regissent l'utilisation de la plateforme de mariage serieuse Storm Connect.</p>

              <h3>2. Acceptation des CGU</h3>
              <p>L'utilisation de la plateforme implique l'acceptation pleine et entiere des presentes CGU.</p>

              <h3>3. Description du Service</h3>
              <p>Storm Connect propose un systeme de mise en relation a trois niveaux :</p>
              <ul>
                <li><strong>Utilisateurs (Celibataires)</strong> : Creation de profil, recherche, expression d'interet</li>
                <li><strong>Tuteurs</strong> : Validation des etapes, reception des notifications, acces aux discussions</li>
                <li><strong>Administrateur</strong> : Validation des profils, gestion des abonnements, facilitation des mises en relation</li>
              </ul>

              <h3>4. Role de la Plateforme</h3>
              <p>Storm Connect agit uniquement comme <strong>facilitateur</strong> de mise en relation. La plateforme ne garantit en aucun cas le succes d'une mise en relation, la veracite des informations fournies par les utilisateurs, ni l'issue d'un mariage ou d'une relation.</p>

              <h3>5. Obligations des Utilisateurs</h3>
              <p>Les utilisateurs s'engagent a :</p>
              <ul>
                <li>Fournir des informations exactes et a jour</li>
                <li>Respecter les autres utilisateurs</li>
                <li>Ne pas utiliser la plateforme a des fins frauduleuses</li>
                <li>Renseigner les coordonnees d'un tuteur valide lors de l'inscription (pour les femmes)</li>
              </ul>

              <h3>6. Protection des Donnees (RGPD)</h3>
              <p>Conformement au RGPD, vous disposez d'un droit d'acces, de rectification, de suppression et de portabilite de vos donnees personnelles. Contactez-nous a tout moment pour exercer ces droits.</p>

              <h3>7. Abonnements et Paiements</h3>
              <p>Les abonnements sont geres via Stripe. Les paiements sont securises. Aucun remboursement n'est possible apres activation d'un abonnement, sauf en cas d'erreur technique avere.</p>

              <h3>8. Responsabilite</h3>
              <p>Storm Connect ne peut etre tenu responsable des relations entre utilisateurs ou des consequences decoulant de ces relations.</p>

              <h3>9. Modification des CGU</h3>
              <p>Les CGU peuvent etre modifiees a tout moment. Les utilisateurs seront informes des modifications importantes par email.</p>

              <h3>10. Contact</h3>
              <p>Pour toute question : <strong>noreply@mohastormconnect.com</strong></p>
            </div>
            <div className="cgu-modal-footer">
              <button
                className="btn btn-primary cgu-accept-btn"
                onClick={() => {
                  setFormData((prev) => ({ ...prev, cgu_accepted: true }));
                  setShowCguModal(false);
                }}
              >
                J'accepte les CGU
              </button>
              <button className="btn btn-secondary" onClick={() => setShowCguModal(false)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="auth-container auth-container--register">
        <div className="auth-register-layout">
          <div className="auth-register-form">
            <div className="auth-register-brand">
              <div className="auth-register-brand-icon">
                <img src={stom} alt="Storm Connect" className="brand-icon-img" />
              </div>
              <span className="auth-register-brand-text">Storm Connect</span>
            </div>
            <div className="auth-card auth-card--wide">
              <h2>Creez votre profil</h2>

              <div className="auto-progress-bar-wrap">
                <div className="auto-progress-steps">
                  {stepLabels.map(({ s, label }) => (
                    <div key={s} className="auto-progress-step">
                      <div className={`auto-progress-dot ${step > s ? 'done' : step === s ? 'current' : ''}`}>
                        {step > s ? '\u2713' : s}
                      </div>
                      <span className={step >= s ? 'active' : ''}>{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {errors.submit && <p className="error-message">{errors.submit}</p>}

              <form id="register-form" onSubmit={handleSubmit}>
                {step === 1 && (
                  <>
                    <div className="form-group">
                      <label>Genre *</label>
                      <select name="gender" value={formData.gender} onChange={handleChange}>
                        <option value="male">Homme</option>
                        <option value="female">Femme</option>
                        <option value="other">Autre</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Prenom *</label>
                      <input type="text" name="first_name" value={formData.first_name} onChange={handleChange} />
                      {errors.first_name && <p className="error-message">{errors.first_name}</p>}
                    </div>
                    <div className="form-group">
                      <label>Date de naissance *</label>
                      <input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleChange} />
                      {errors.date_of_birth && <p className="error-message">{errors.date_of_birth}</p>}
                    </div>
                  </>
                )}

                {step === 2 && (
                  <>
                    <div className="form-group">
                      <label>Email *</label>
                      <input type="email" name="email" value={formData.email} onChange={handleChange} />
                      {errors.email && <p className="error-message">{errors.email}</p>}
                    </div>
                    <div className="form-group">
                      <label>Mot de passe *</label>
                      <input type="password" name="password" value={formData.password} onChange={handleChange} />
                      <ul className="password-rules">
                        {PASSWORD_RULES.map((rule) => (
                          <li key={rule.id} className={rule.test(formData.password) ? 'valid' : ''}>
                            {rule.label}
                          </li>
                        ))}
                      </ul>
                      {errors.password && <p className="error-message">{errors.password}</p>}
                    </div>
                    <div className="form-group">
                      <label>Confirmer le mot de passe *</label>
                      <input type="password" name="password_confirm" value={formData.password_confirm} onChange={handleChange} />
                      {errors.password_confirm && <p className="error-message">{errors.password_confirm}</p>}
                    </div>
                    {isMale && (
                      <>
                        <div className="form-group">
                          <label className="cgu-checkbox-label">
                            <input type="checkbox" name="gdpr_consent" checked={formData.gdpr_consent} onChange={handleChange} />
                            <span>{"J'accepte le traitement de mes donnees personnelles (RGPD)"}</span>
                          </label>
                          {errors.gdpr_consent && <p className="error-message">{errors.gdpr_consent}</p>}
                        </div>
                        <div className="form-group">
                          <label className="cgu-checkbox-label">
                            <input type="checkbox" name="cgu_accepted" checked={formData.cgu_accepted} onChange={handleChange} />
                            <span>
                              {"J'ai lu et j'accepte les "}
                              <button type="button" className="cgu-link" onClick={() => setShowCguModal(true)}>
                                Conditions Generales d'Utilisation
                              </button>
                            </span>
                          </label>
                          {errors.cgu_accepted && <p className="error-message">{errors.cgu_accepted}</p>}
                        </div>
                      </>
                    )}
                  </>
                )}

                {step === 3 && (
                  <>
                    <div className="form-group">
                      <label>Nom du tuteur *</label>
                      <input type="text" name="guardian_name" value={formData.guardian_name} onChange={handleChange} />
                      {errors.guardian_name && <p className="error-message">{errors.guardian_name}</p>}
                    </div>
                    <div className="form-group">
                      <label>Email du tuteur *</label>
                      <input type="email" name="guardian_email" value={formData.guardian_email} onChange={handleChange} />
                      {errors.guardian_email && <p className="error-message">{errors.guardian_email}</p>}
                    </div>
                    <div className="form-group">
                      <label>Telephone du tuteur</label>
                      <input type="tel" name="guardian_phone" value={formData.guardian_phone} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                      <label>Relation</label>
                      <select name="guardian_relationship" value={formData.guardian_relationship} onChange={handleChange}>
                        <option value="parent">Parent</option>
                        <option value="sibling">Frere/Soeur</option>
                        <option value="friend">Ami(e)</option>
                        <option value="other">Autre</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="cgu-checkbox-label">
                        <input type="checkbox" name="gdpr_consent" checked={formData.gdpr_consent} onChange={handleChange} />
                        <span>{"J'accepte le traitement de mes donnees personnelles (RGPD)"}</span>
                      </label>
                      {errors.gdpr_consent && <p className="error-message">{errors.gdpr_consent}</p>}
                    </div>
                    <div className="form-group">
                      <label className="cgu-checkbox-label">
                        <input type="checkbox" name="cgu_accepted" checked={formData.cgu_accepted} onChange={handleChange} />
                        <span>
                          {"J'ai lu et j'accepte les "}
                          <button type="button" className="cgu-link" onClick={() => setShowCguModal(true)}>
                            Conditions Generales d'Utilisation
                          </button>
                        </span>
                      </label>
                      {errors.cgu_accepted && <p className="error-message">{errors.cgu_accepted}</p>}
                    </div>
                  </>
                )}
              </form>

              <div className="step-buttons">
                {step > 1 && (
                  <button type="button" className="btn btn-secondary" onClick={prevStep}>
                    {'\u2190'} Retour
                  </button>
                )}
                {step === 1 && isStepComplete(1) && (
                  <button type="button" className="btn btn-primary" onClick={nextStep}>
                    Suivant {'\u2192'}
                  </button>
                )}
                {step === totalSteps && isStepComplete(totalSteps) && (
                  <button type="submit" form="register-form" className="btn btn-primary">
                    {loading ? 'En cours...' : "S'inscrire"}
                  </button>
                )}
              </div>

              <p className="auth-link">
                {"Deja un compte ? "}<Link to="/login">Se connecter</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Register;
