import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PaymentModal from '../components/PaymentModal';
import stom from '../assets/stom.PNG';
import fb from '../assets/fb.jpg';
import zap from '../assets/zap.jpg';
import insta from '../assets/insta.jpg';
import snap from '../assets/snap.png';
import jeje from '../assets/jeje.jpg';
import kok from '../assets/kok.jpg';
import './Home.css';

const HERO_IMAGES = [jeje, kok];
const ADMIN_APP_URL = process.env.REACT_APP_ADMIN_URL || 'http://localhost:3001';

const Home = () => {
  const { isAuthenticated, user } = useAuth();
  const [heroIndex, setHeroIndex] = useState(0);
  const [paymentPlan, setPaymentPlan] = useState(null);


  useEffect(() => {
    const interval = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);


  return (
    <div className="home-page">
      {/* Navbar */}
      <nav className="home-navbar">
        <div className="home-navbar-content">
          <Link to="/" className="home-logo">
            <img src={stom} alt="Storm Connect" className="home-logo-img" />
            Storm Connex
          </Link>
          <div className="home-nav-links">
            {isAuthenticated ? (
              user?.role === 'admin' ? (
                <a href={ADMIN_APP_URL} className="btn-nav btn-primary-nav">Back Office</a>
              ) : (
                <Link to="/user" className="btn-nav btn-primary-nav">Mon espace</Link>
              )
            ) : (
              <>
                <Link to="/login" className="btn-nav btn-outline-nav">
                  Connexion
                </Link>
                <Link to="/register" className="btn-nav btn-primary-nav">
                  S'inscrire
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section">
        <div
          className="hero-background"
          style={{ backgroundImage: `url(${HERO_IMAGES[heroIndex]})` }}
        >
          <div className="hero-overlay"></div>
        </div>
        <div className="hero-content">
          <h1 className="hero-title">
            Trouvez l'amour <span className="highlight">authentique</span>
          </h1>
          <p className="hero-subtitle">
            Rejoignez des milliers de célibataires sérieux à la recherche d'une relation durable.
            Notre plateforme vous accompagne dans votre quête du bonheur.
          </p>
          <div className="hero-buttons">
            <Link to="/register" className="btn-hero btn-primary-hero">
              Commencer gratuitement
            </Link>
            <Link to="/login" className="btn-hero btn-secondary-hero">
              J'ai déjà un compte
            </Link>
          </div>
          <div className="hero-stats">
            <div className="stat-item">
              <span className="stat-number">10K+</span>
              <span className="stat-label">Membres actifs</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <span className="stat-number">119+</span>
              <span className="stat-label">Couples formés</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <span className="stat-number">98%</span>
              <span className="stat-label">Satisfaction</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="section-container">
          <h2 className="section-title">Pourquoi nous choisir ?</h2>
          <p className="section-subtitle">
            Une approche moderne et respectueuse des rencontres
          </p>
          
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <img src="/cadena.jpeg" alt="Profils vérifiés" />
              </div>
              <h3>Profils vérifiés</h3>
              <p>Tous nos membres passent par une vérification d'identité pour garantir des rencontres authentiques.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <img src="/coeur.jpeg" alt="Matching intelligent" />
              </div>
              <h3>Matching intelligent</h3>
              <p>Notre algorithme vous propose des profils compatibles selon vos critères et vos valeurs.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <img src="/famille.jpeg" alt="Accompagnement familial" />
              </div>
              <h3>Accompagnement familial</h3>
              <p>Option unique : impliquez un tuteur de confiance dans votre démarche de rencontre.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <img src="/sms.jpeg" alt="Messagerie sécurisée" />
              </div>
              <h3>Messagerie sécurisée</h3>
              <p>Échangez en toute sécurité avec vos matchs dans un environnement bienveillant.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <img src="/emogi.jpeg" alt="Intentions sérieuses" />
              </div>
              <h3>Intentions sérieuses</h3>
              <p>Une communauté de célibataires engagés à la recherche d'une relation durable.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <img src="/etoile.jpeg" alt="Support 24/7" />
              </div>
              <h3>Support 24/7</h3>
              <p>Notre équipe est disponible pour vous accompagner à chaque étape de votre parcours.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="how-it-works-section">
        <div className="section-container">
          <h2 className="section-title">Comment ça marche ?</h2>
          <p className="section-subtitle">
            Trouvez l'amour en 4 étapes simples
          </p>
          
          <div className="steps-container">
            <div className="step-card">
              <div className="step-number">1</div>
              <h3>Créez votre profil</h3>
              <p>Inscrivez-vous gratuitement et complétez votre profil avec vos informations et photos.</p>
            </div>
            
            <div className="step-arrow">→</div>
            
            <div className="step-card">
              <div className="step-number">2</div>
              <h3>Découvrez des profils</h3>
              <p>Parcourez les profils compatibles et exprimez votre intérêt en likant.</p>
            </div>
            
            <div className="step-arrow">→</div>
            
            <div className="step-card">
              <div className="step-number">3</div>
              <h3>Matchez</h3>
              <p>Quand l'intérêt est mutuel, c'est un match ! Vous pouvez commencer à discuter.</p>
            </div>
            
            <div className="step-arrow">→</div>
            
            <div className="step-card">
              <div className="step-number">4</div>
              <h3>Rencontrez-vous</h3>
              <p>Apprenez à vous connaître et organisez votre première rencontre.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="testimonials-section" style={{ backgroundImage: `url(${jeje})` }}>
        <div className="section-container">
          <h2 className="section-title">Ils ont trouvé l'amour</h2>
          <p className="section-subtitle">
            Découvrez les témoignages de nos membres
          </p>
          
          <div className="testimonials-grid">
            <div className="testimonial-card">
              <div className="testimonial-content">
                <p>"Grâce à Storm Connect, j'ai rencontré l'homme de ma vie. L'approche respectueuse et l'implication de nos familles ont rendu cette rencontre encore plus spéciale."</p>
              </div>
              <div className="testimonial-author">
                <div className="author-avatar">S</div>
                <div className="author-info">
                  <h4>Sarah, 28 ans</h4>
                  <p>Mariée </p>
                </div>
              </div>
            </div>
            
            <div className="testimonial-card">
              <div className="testimonial-content">
                <p>"Je cherchais une relation sérieuse et j'ai trouvé ma future épouse ici. Le système de matching est vraiment efficace et les profils sont de qualité."</p>
              </div>
              <div className="testimonial-author">
                <div className="author-avatar">A</div>
                <div className="author-info">
                  <h4>Ahmed, 32 ans</h4>
                  <p>Fiancé</p>
                </div>
              </div>
            </div>
            
            <div className="testimonial-card">
              <div className="testimonial-content">
                <p>"La possibilité d'impliquer un tuteur m'a rassurée. J'ai pu faire des rencontres en toute confiance et j'ai finalement trouvé mon âme sœur."</p>
              </div>
              <div className="testimonial-author">
                <div className="author-avatar">F</div>
                <div className="author-info">
                  <h4>Fatima, 26 ans</h4>
                  <p>En couple </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="pricing-section">
        <div className="section-container">
          <div className="pricing-header">
            <span className="pricing-label">Abonnements</span>
            <h2 className="section-title">Choisissez votre plan</h2>
            <p className="section-subtitle">Commencez gratuitement, passez au premium quand vous êtes prêt(e)</p>
          </div>

          <div className="pricing-grid">

            {/* Plan Gratuit */}
            <div className="pricing-card">
              <div className="pricing-card-header">
                <span className="pricing-plan-icon">🆓</span>
                <h3 className="pricing-plan-name">Gratuit</h3>
                
                <p className="pricing-desc">Pour découvrir la plateforme et commencer vos rencontres</p>
              </div>
              <ul className="pricing-features">
                <li className="feat-yes">✓ Création de profil complète</li>
                <li className="feat-yes">✓ Parcourir les profils</li>
                <li className="feat-yes">✓ 5 likes par jour</li>
                <li className="feat-yes">✓ 3 messages par match</li>
                <li className="feat-no">✗ Voir qui vous a liké</li>
                <li className="feat-no">✗ Messages illimités</li>
                <li className="feat-no">✗ Profil boosté</li>
                <li className="feat-no">✗ Badge exclusif</li>
              </ul>
              <Link to={isAuthenticated ? '/user' : '/register'} className="pricing-btn pricing-btn-outline">
                {isAuthenticated ? 'Mon espace' : 'Commencer gratuitement'}
              </Link>
            </div>

            {/* Plan Premium — populaire */}
            <div className="pricing-card pricing-card-popular">
              <div className="pricing-popular-badge">⭐ Le plus populaire</div>
              <div className="pricing-card-header">
                <span className="pricing-plan-icon">💎</span>
                <h3 className="pricing-plan-name">Premium</h3>
                <div className="pricing-price">
                  <span className="pricing-amount">29,99 €</span>
                  <span className="pricing-period">/ mois</span>
                </div>
                <p className="pricing-desc">Pour booster vos chances et trouver l'amour plus vite</p>
              </div>
              <ul className="pricing-features">
                <li className="feat-yes">✓ Tout ce qui est gratuit</li>
                <li className="feat-yes">✓ Matching illimité</li>
                <li className="feat-yes">✓ Messages illimités</li>
                <li className="feat-yes">✓ Voir qui vous a liké</li>
                <li className="feat-yes">✓ Profil boosté (×3)</li>
                <li className="feat-yes">✓ Support prioritaire</li>
                <li className="feat-no">✗ Badge Gold exclusif</li>
                <li className="feat-no">✗ Profil boosté (×10)</li>
              </ul>
              <button
                className="pricing-btn pricing-btn-premium"
                onClick={() => isAuthenticated ? setPaymentPlan('premium') : window.location.href = '/register'}
              >
                {isAuthenticated ? '💎 Choisir Premium' : 'S\'inscrire pour commencer'}
              </button>
            </div>

            {/* Plan Gold */}
            <div className="pricing-card pricing-card-gold">
              <div className="pricing-card-header">
                <span className="pricing-plan-icon">🥇</span>
                <h3 className="pricing-plan-name">Gold</h3>
                <div className="pricing-price">
                  <span className="pricing-amount">39,99 €</span>
                  <span className="pricing-period">/ mois</span>
                </div>
                <p className="pricing-desc">L'expérience ultime pour les célibataires les plus sérieux</p>
              </div>
              <ul className="pricing-features">
                <li className="feat-yes">✓ Tout ce qui est Premium</li>
                <li className="feat-yes">✓ Profil boosté (×10)</li>
                <li className="feat-yes">✓ Badge Gold exclusif</li>
                <li className="feat-yes">✓ Accès VIP en avant-première</li>
                <li className="feat-yes">✓ Gestionnaire dédié</li>
                <li className="feat-yes">✓ Annulation sans engagement</li>
                <li className="feat-yes">✓ Statistiques de profil</li>
                <li className="feat-yes">✓ Filtres de recherche avancés</li>
              </ul>
              <button
                className="pricing-btn pricing-btn-gold"
                onClick={() => isAuthenticated ? setPaymentPlan('gold') : window.location.href = '/register'}
              >
                {isAuthenticated ? '🥇 Choisir Gold' : 'S\'inscrire pour commencer'}
              </button>
            </div>

          </div>

          <p className="pricing-note">
            🔒 Paiement sécurisé SSL · Annulable à tout moment · Sans engagement
          </p>
        </div>
      </section>

      {/* Modal paiement */}
      {paymentPlan && (
        <PaymentModal
          plan={paymentPlan}
          onClose={() => setPaymentPlan(null)}
          onSuccess={() => setPaymentPlan(null)}
        />
      )}

      {/* CTA Section */}
      <section className="cta-section">
        <div className="cta-content">
          <h2>Prêt(e) à trouver l'amour ?</h2>
          <p>Rejoignez notre communauté et commencez votre histoire aujourd'hui.</p>
          <Link to="/register" className="btn-cta">
            Créer mon profil gratuitement
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <h3>⚡ Storm Connect</h3>
            <p>La plateforme de rencontres pour les cœurs sincères.</p>
          </div>
          <div className="footer-links">
            <div className="footer-column">
              <h4>Navigation</h4>
              <Link to="/login">Connexion</Link>
              <Link to="/register">Inscription</Link>
            </div>
            <div className="footer-column">
              <h4>Légal</h4>
              <a href="#">Conditions d'utilisation</a>
              <a href="#">Politique de confidentialité</a>
              <a href="#">RGPD</a>
            </div>
            <div className="footer-column">
              <h4>Contact</h4>
              <a href="mailto:contact@stormconnect.com">contact@stormconnect.com</a>
              <a href="#">Support</a>
              <div className="footer-socials">
                <a href="https://www.facebook.com" target="_blank" rel="noopener noreferrer" className="social-link">
                  <img src={fb} alt="Facebook" />
                </a>
                <a href="https://wa.me" target="_blank" rel="noopener noreferrer" className="social-link">
                  <img src={zap} alt="WhatsApp" />
                </a>
                <a href="https://www.instagram.com/mohaa_storm?igsh=NTdrend2cGR2Yzk5&utm_source=qr" target="_blank" rel="noopener noreferrer" className="social-link">
                  <img src={insta} alt="Instagram" />
                </a>
                <a href="https://www.snapchat.com/@marega92?invite_id=b6jGtAzo&locale=fr_FR&share_id=oE8E8CBDRoC7vHoJnVTyGA&sid=e9c5b584de724a25bcc69bf0275b11c8" target="_blank" rel="noopener noreferrer" className="social-link">
                  <img src={snap} alt="Snapchat" />
                </a>
                <a href="https://www.tiktok.com/@mohaa_storm?_r=1&_t=ZN-95auM0WZnza" target="_blank" rel="noopener noreferrer" className="social-link social-link-tiktok">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" aria-label="TikTok">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.75a4.85 4.85 0 0 1-1.01-.06z"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2024 Storm Connect. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
