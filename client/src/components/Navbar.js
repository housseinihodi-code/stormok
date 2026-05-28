import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import stom from '../assets/stom.PNG';
import PaymentModal from './PaymentModal';
import './Navbar.css';

// URL du back office admin (app séparée sur le port 3001)
const ADMIN_APP_URL = process.env.REACT_APP_ADMIN_URL || 'http://localhost:3001';

const Navbar = () => {
  const auth = useAuth();
  const { user, logout, isAdmin, isGuardian, unreadMessagesCount, likesReceivedCount } = auth;
  const unreadNotificationsCount = auth.unreadNotificationsCount ?? 0;
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [abonnementOpen, setAbonnementOpen] = useState(false);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [mobileAbonnementOpen, setMobileAbonnementOpen] = useState(false);
  const [paymentPlan, setPaymentPlan] = useState(null); // 'premium' | 'gold' | null

  const openPayment = (plan) => {
    setPaymentPlan(plan);
    setAbonnementOpen(false);
    setMobileMenuOpen(false);
    setMobileAbonnementOpen(false);
  };
  const settingsRef = useRef(null);
  const abonnementRef = useRef(null);

  // Ferme le dropdown si on clique en dehors
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setSettingsOpen(false);
      }
      if (abonnementRef.current && !abonnementRef.current.contains(e.target)) {
        setAbonnementOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getDashboardLink = () => {
    if (isGuardian) return '/guardian';
    if (isAdmin) return '/'; // Admin : reste sur le site client, lien "Back Office" ouvre l'app admin
    return '/user';
  };

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to={getDashboardLink()} className="navbar-brand">
          <span className="brand-icon">
            <img src={stom} alt="Storm Connect" className="brand-icon-img" />
          </span>
          <span className="brand-text">Storm Connex</span>
        </Link>
        
        {user && (
          <>
            {/* Menu Desktop */}
            <div className="navbar-menu desktop-menu">
              {!isAdmin && !isGuardian && (
                <>
                  <Link
                    to="/user/match"
                    className={`nav-item ${isActive('/user/match') ? 'active' : ''}`}
                  >
                    <span className="nav-icon">💕</span>
                    <span className="nav-label">Match</span>
                    {likesReceivedCount > 0 && (
                      <span className="nav-badge likes">
                        {likesReceivedCount > 99 ? '99+' : likesReceivedCount}
                      </span>
                    )}
                  </Link>
                  <Link
                    to="/user/alaune"
                    className={`nav-item ${isActive('/user/alaune') ? 'active' : ''}`}
                  >
                    <span className="nav-icon">⭐</span>
                    <span className="nav-label">À la une</span>
                  </Link>
                  <Link
                    to="/user/conversations"
                    className={`nav-item ${isActive('/user/conversations') ? 'active' : ''}`}
                  >
                    <span className="nav-icon">💬</span>
                    <span className="nav-label">Messages</span>
                    {unreadMessagesCount > 0 && (
                      <span className="nav-badge messages">
                        {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                      </span>
                    )}
                  </Link>
                  
                  <Link 
                    to="/user/notifications" 
                    className={`nav-item ${isActive('/user/notifications') ? 'active' : ''}`}
                  >
                    <span className="nav-icon">🔔</span>
                    <span className="nav-label">Notifications</span>
                    {unreadNotificationsCount > 0 && (
                      <span className="nav-badge notifications">
                        {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                      </span>
                    )}
                  </Link>
                </>
              )}

              {isGuardian && (
                <>
                  <Link to="/guardian" className={`nav-item ${isActive('/guardian') && location.pathname === '/guardian' ? 'active' : ''}`}>
                    <span className="nav-icon">📊</span>
                    <span className="nav-label">Tableau de bord</span>
                  </Link>
                  <Link to="/guardian/discussions" className={`nav-item ${isActive('/guardian/discussions') ? 'active' : ''}`}>
                    <span className="nav-icon">💬</span>
                    <span className="nav-label">Discussions</span>
                  </Link>
                </>
              )}
              
              {isAdmin && (
                <a href={ADMIN_APP_URL} target="_blank" rel="noopener noreferrer" className="nav-item nav-item-external">
                  <span className="nav-icon">⚡</span>
                  <span className="nav-label">Back Office</span>
                </a>
              )}

              {/* Photo + Nom à l'extrémité */}
              

              {/* Dropdown Abonnement */}
              {!isAdmin && !isGuardian && (
                <div className="settings-dropdown" ref={abonnementRef}>
                  <button
                    className="settings-btn"
                    onClick={() => setAbonnementOpen((prev) => !prev)}
                  >
                    <span className="settings-icon">⭐</span>
                    <span className="settings-label">Abonnement ▾</span>
                  </button>
                  {abonnementOpen && (
                    <div className="settings-menu">
                      <button
                        className="settings-menu-item"
                        onClick={() => openPayment('premium')}
                      >
                        <span>💎</span> Premium
                      </button>
                      <hr className="settings-divider" />
                      <button
                        className="settings-menu-item"
                        onClick={() => openPayment('gold')}
                      >
                        <span>🥇</span> Gold
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Dropdown Réglages */}
              <div className="settings-dropdown" ref={settingsRef}>
                <button
                  className="settings-btn"
                  onClick={() => setSettingsOpen((prev) => !prev)}
                >
                  <span className="settings-icon">⚙️</span>
                  <span className="settings-label">Réglages ▾</span>
                </button>

                {settingsOpen && (
                  <div className="settings-menu">
                    <Link
                      to="/user/blocked"
                      className="settings-menu-item"
                      onClick={() => setSettingsOpen(false)}
                    >
                      <span>🚫</span> Utilisateurs bloqués
                    </Link>
                    <hr className="settings-divider" />
                    <button onClick={handleLogout} className="settings-menu-item settings-logout">
                      <span>🚪</span> Déconnexion
                    </button>
                  </div>
                )}
              </div>
              <Link to="/user/profile" className={`nav-profile-link ${isActive('/user/profile') ? 'active' : ''}`}>
                <div className="nav-profile-avatar">
                  {user?.profile_picture_url ? (
                    <img src={user.profile_picture_url} alt={user.first_name} />
                  ) : (
                    <span>{user?.first_name?.[0] || '?'}</span>
                  )}
                </div>
                <span>{user?.first_name} {user?.last_name}</span>
              </Link>
            </div>

            {/* Bouton Menu Mobile */}
            <button 
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <span className={`hamburger ${mobileMenuOpen ? 'open' : ''}`}></span>
            </button>

            {/* Menu Mobile */}
            {mobileMenuOpen && (
              <div className="mobile-menu">
                {!isAdmin && !isGuardian && (
                  <>
                    <Link to="/user/match" className="mobile-nav-item" onClick={() => setMobileMenuOpen(false)}>
                      <span>💕</span> Match
                      {likesReceivedCount > 0 && <span className="mobile-badge">{likesReceivedCount}</span>}
                    </Link>
                    <Link to="/user/alaune" className="mobile-nav-item" onClick={() => setMobileMenuOpen(false)}>
                      <span>⭐</span> À la une
                    </Link>
                    <Link to="/user/conversations" className="mobile-nav-item" onClick={() => setMobileMenuOpen(false)}>
                      <span>💬</span> Messages
                      {unreadMessagesCount > 0 && <span className="mobile-badge">{unreadMessagesCount}</span>}
                    </Link>
                    <Link to="/user/notifications" className="mobile-nav-item" onClick={() => setMobileMenuOpen(false)}>
                      <span>🔔</span> Notifications
                      {unreadNotificationsCount > 0 && <span className="mobile-badge">{unreadNotificationsCount}</span>}
                    </Link>
                    <hr className="mobile-divider" />

                    {/* Accordéon Abonnement */}
                    <button
                      className="mobile-accordion-btn"
                      onClick={() => setMobileAbonnementOpen((prev) => !prev)}
                    >
                      <span>⭐</span> Abonnement
                      <span className="mobile-accordion-arrow">{mobileAbonnementOpen ? '▴' : '▾'}</span>
                    </button>
                    {mobileAbonnementOpen && (
                      <div className="mobile-accordion-content">
                        <button className="mobile-nav-item mobile-sub-item" onClick={() => openPayment('premium')}>
                          <span>💎</span> Premium
                        </button>
                        <button className="mobile-nav-item mobile-sub-item" onClick={() => openPayment('gold')}>
                          <span>🥇</span> Gold
                        </button>
                      </div>
                    )}

                    <hr className="mobile-divider" />

                    {/* Accordéon Réglages */}
                    <button
                      className="mobile-accordion-btn"
                      onClick={() => setMobileSettingsOpen((prev) => !prev)}
                    >
                      <span>⚙️</span> Réglages
                      <span className="mobile-accordion-arrow">{mobileSettingsOpen ? '▴' : '▾'}</span>
                    </button>
                    {mobileSettingsOpen && (
                      <div className="mobile-accordion-content">
                        <Link to="/user/profile" className="mobile-nav-item mobile-sub-item" onClick={() => setMobileMenuOpen(false)}>
                          <span>👤</span> Profil
                        </Link>
                        <Link to="/user/blocked" className="mobile-nav-item mobile-sub-item" onClick={() => setMobileMenuOpen(false)}>
                          <span>🚫</span> Bloqués
                        </Link>
                      </div>
                    )}
                  </>
                )}
                {isGuardian && (
                  <>
                    <Link to="/guardian" className="mobile-nav-item" onClick={() => setMobileMenuOpen(false)}>
                      <span>📊</span> Tableau de bord
                    </Link>
                    <Link to="/guardian/discussions" className="mobile-nav-item" onClick={() => setMobileMenuOpen(false)}>
                      <span>💬</span> Discussions
                    </Link>
                    <hr className="mobile-divider" />
                    <Link to="/user/profile" className="mobile-nav-item" onClick={() => setMobileMenuOpen(false)}>
                      <span>👤</span> Profil
                    </Link>
                  </>
                )}
                {isAdmin && (
                  <>
                    <a href={ADMIN_APP_URL} target="_blank" rel="noopener noreferrer" className="mobile-nav-item" onClick={() => setMobileMenuOpen(false)}>
                      <span>⚡</span> Back Office
                    </a>
                    <hr className="mobile-divider" />
                    <Link to="/user/profile" className="mobile-nav-item" onClick={() => setMobileMenuOpen(false)}>
                      <span>👤</span> Profil
                    </Link>
                  </>
                )}
                <button onClick={handleLogout} className="mobile-logout-btn">
                  <span>🚪</span> Déconnexion
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal paiement */}
      {paymentPlan && (
        <PaymentModal
          plan={paymentPlan}
          onClose={() => setPaymentPlan(null)}
          onSuccess={() => setPaymentPlan(null)}
        />
      )}
    </nav>
  );
};

export default Navbar;
