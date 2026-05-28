import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './AlaUne.css';

const AlaUne = () => {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [imgErrors, setImgErrors] = useState({});

  useEffect(() => {
    axios.get('/api/users/featured')
      .then(res => setProfiles(res.data.profiles || []))
      .catch(err => console.error('Erreur chargement à la une:', err))
      .finally(() => setLoading(false));
  }, []);

  const onImgError = (id) => setImgErrors(prev => ({ ...prev, [id]: true }));

  const formatAge = (age) => age ? `${age} ans` : '';

  const formatLocation = (city, country) => {
    if (city && country) return `${city}, ${country}`;
    return city || country || '';
  };

  if (loading) {
    return (
      <div className="alaune-container">
        <div className="alaune-header">
          <h1 className="alaune-title">⭐ À la une</h1>
          <p className="alaune-subtitle">Profils sélectionnés par nos soins</p>
        </div>
        <div className="alaune-grid">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="alaune-card skeleton-card">
              <div className="skeleton-photo"></div>
              <div className="skeleton-info">
                <div className="skeleton-line w70"></div>
                <div className="skeleton-line w50"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (profiles.length === 0) {
    return (
      <div className="alaune-container">
        <div className="alaune-header">
          <h1 className="alaune-title">⭐ À la une</h1>
          <p className="alaune-subtitle">Profils sélectionnés par nos soins</p>
        </div>
        <div className="alaune-empty">
          <div className="alaune-empty-icon">🌟</div>
          <h3>Aucun profil à la une pour le moment</h3>
          <p>Revenez bientôt, notre équipe sélectionne régulièrement des profils de qualité.</p>
          <button className="alaune-back-btn" onClick={() => navigate('/user/match')}>
            Découvrir des profils
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="alaune-container">
      <div className="alaune-header">
        <h1 className="alaune-title">⭐ À la une</h1>
        <p className="alaune-subtitle">
          {profiles.length} profil{profiles.length > 1 ? 's' : ''} sélectionné{profiles.length > 1 ? 's' : ''} par notre équipe
        </p>
      </div>

      <div className="alaune-grid">
        {profiles.map(profile => (
          <div key={profile.id} className="alaune-card">
            <div className="alaune-card-photo">
              {!imgErrors[profile.id] && profile.profile_picture_url ? (
                <img
                  src={profile.profile_picture_url}
                  alt={profile.first_name}
                  onError={() => onImgError(profile.id)}
                />
              ) : (
                <div className="alaune-avatar-placeholder">
                  {profile.first_name?.[0] || '?'}
                </div>
              )}
              <div className="alaune-card-overlay">
                <div className="alaune-featured-badge">⭐ Sélectionné</div>
                {profile.subscription_status === 'gold' && (
                  <div className="alaune-sub-badge gold">🥇 Gold</div>
                )}
                {profile.subscription_status === 'premium' && (
                  <div className="alaune-sub-badge premium">💎 Premium</div>
                )}
              </div>
            </div>

            <div className="alaune-card-info">
              <div className="alaune-card-name-row">
                <h3 className="alaune-card-name">
                  {profile.first_name}
                  {profile.age ? <span className="alaune-card-age">, {profile.age} ans</span> : null}
                </h3>
              </div>

              {formatLocation(profile.city, profile.country) && (
                <p className="alaune-card-location">
                  📍 {formatLocation(profile.city, profile.country)}
                </p>
              )}

              {profile.profession && (
                <p className="alaune-card-profession">💼 {profile.profession}</p>
              )}

              {profile.religion && (
                <p className="alaune-card-religion">🕌 {profile.religion}</p>
              )}

              {profile.bio && (
                <p className="alaune-card-bio">
                  {profile.bio.length > 100 ? profile.bio.substring(0, 100) + '…' : profile.bio}
                </p>
              )}

              <button
                className="alaune-like-btn"
                onClick={() => navigate('/user/match')}
                title="Trouver ce profil dans la section Match"
              >
                💕 Trouver dans Match
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AlaUne;
