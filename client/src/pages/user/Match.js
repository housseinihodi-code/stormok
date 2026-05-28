import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import './Match.css';

/* ─────────────────────────── MODAL PROFIL ─────────────────────────── */
const ProfileModal = ({ profile, onClose, onLike, liked, currentUserId, calculateAge }) => {
  const [profilePosts, setProfilePosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [showPosts, setShowPosts] = useState(false);

  useEffect(() => {
    const fetchUserPosts = async () => {
      try {
        const res = await axios.get(`/api/posts/user/${profile._id}`);
        setProfilePosts(res.data.posts || []);
      } catch { setProfilePosts([]); }
      setLoadingPosts(false);
    };
    fetchUserPosts();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [profile._id]);

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const mainPhoto = profile.profile_picture_url || profile.photos?.[0];

  const glassItems = [
    profile.religion && { icon: '🙏', text: profile.religion + (profile.faith?.length ? ` · ${Array.isArray(profile.faith) ? profile.faith[0] : profile.faith}` : '') },
    profile.personality?.length > 0 && { icon: '🤍', text: (Array.isArray(profile.personality) ? profile.personality : [profile.personality]).slice(0, 2).join(', ') },
    profile.profession && { icon: '💼', text: profile.profession },
    profile.education && { icon: '🎓', text: profile.education },
    profile.height_cm && { icon: '📏', text: `${profile.height_cm} cm` },
    profile.dress_style && { icon: '👗', text: profile.dress_style },
  ].filter(Boolean).slice(0, 4);

  return (
    <div className="pmodal-overlay" onClick={handleOverlayClick}>
      <div className="pmodal">

        {/* Photo plein écran */}
        <div className="pmodal-bg">
          {mainPhoto
            ? <img src={mainPhoto} alt={profile.first_name} />
            : <div className="pmodal-bg-empty">{profile.first_name?.[0]}{profile.last_name?.[0]}</div>}
          <div className="pmodal-bg-gradient" />
        </div>

        {/* Bouton fermer */}
        <button className="pmodal-close" onClick={onClose}>&#10005;</button>

        {/* Contenu superposé sur la photo */}
        <div className="pmodal-overlay-content">

          {/* Zone infos principale : gauche + droite */}
          <div className="pmodal-main-row">

            {/* Colonne gauche : nom, âge, faits, bio */}
            <div className="pmodal-col-left">
              <h2 className="pmodal-name">{profile.first_name}</h2>
              <p className="pmodal-age-text">{calculateAge(profile.date_of_birth)} ANS</p>

              <div className="pmodal-facts">
                {profile.city && (
                  <p className="pmodal-fact">
                    📍 {profile.city}{profile.country ? `, ${profile.country}` : ''}
                  </p>
                )}
                {profile.smoker === false && <p className="pmodal-fact">🚬 Non fumeur</p>}
                {profile.halal === true && <p className="pmodal-fact">🍖 Halal</p>}
              </div>

              <div className="pmodal-divider-gold">─── ♥ ───</div>

              {profile.bio && (
                <p className="pmodal-bio-text">"{profile.bio}"</p>
              )}

              {profile.interests?.length > 0 && (
                <div className="pmodal-interests-row">
                  {(Array.isArray(profile.interests) ? profile.interests : []).slice(0, 3).map((i, idx) => (
                    <span key={idx} className="pmodal-interest-chip">{i}</span>
                  ))}
                </div>
              )}
            </div>

            {/* Colonne droite : carte verre */}
            {glassItems.length > 0 && (
              <div className="pmodal-col-right">
                <div className="pmodal-glass-card">
                  {glassItems.map((item, idx) => (
                    <React.Fragment key={idx}>
                      <div className="pgc-row">
                        <span className="pgc-icon">{item.icon}</span>
                        <span className="pgc-text">{item.text}</span>
                      </div>
                      {idx < glassItems.length - 1 && <div className="pgc-sep" />}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Barre du bas : like + publications */}
          <div className="pmodal-bottom-bar">
            <button
              className="pmodal-posts-toggle"
              onClick={() => setShowPosts(v => !v)}
            >
              📸 {showPosts ? 'Fermer' : `Publications${profilePosts.length > 0 ? ` (${profilePosts.length})` : ''}`}
            </button>

            <button
              className={`pmodal-like-fab ${liked ? 'liked' : ''}`}
              onClick={() => onLike(profile)}
              disabled={liked}
            >
              {liked ? '✓' : '❤'}
            </button>
          </div>
        </div>

        {/* Panneau publications (glisse par-dessus) */}
        {showPosts && (
          <div className="pmodal-posts-panel">
            <div className="pmodal-posts-panel-header">
              <span>Publications</span>
              <button onClick={() => setShowPosts(false)}>&#10005;</button>
            </div>
            {loadingPosts ? (
              <div className="pmodal-loading">Chargement...</div>
            ) : profilePosts.length === 0 ? (
              <div className="pmodal-no-posts">
                <span>📸</span>
                <p>Aucune publication pour l'instant</p>
              </div>
            ) : (
              <div className="pmodal-posts-grid">
                {profilePosts.map(post => (
                  <div key={post._id} className="pmodal-post-item">
                    <img src={post.photo_url} alt="" />
                    {post.caption && <div className="pmodal-post-caption">{post.caption}</div>}
                    <div className="pmodal-post-footer">
                      <span>❤️ {post.likes?.length ?? 0}</span>
                      <span>{new Date(post.createdAt).toLocaleDateString('fr-FR')}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ─────────────────────────── PAGE PRINCIPALE ─────────────────────────── */
const UserMatch = () => {
  const { user, refreshLikesCount } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('likes');
  const [discoverTab, setDiscoverTab] = useState('profiles');

  const [allProfiles, setAllProfiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState([]);
  const [likesReceived, setLikesReceived] = useState([]);
  const [loading, setLoading] = useState(true);
  const [likedIds, setLikedIds] = useState(new Set());

  // Modal profil
  const [selectedProfile, setSelectedProfile] = useState(null);

  // Publication
  const [caption, setCaption] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [posting, setPosting] = useState(false);
  const fileInputRef = useRef();

  // Suivi des erreurs de chargement d'images par ID de profil
  const [imgErrors, setImgErrors] = useState({});
  const onImgError = (id) => setImgErrors(prev => ({ ...prev, [id]: true }));

  const calculateAge = (dob) => {
    if (!dob) return '?';
    const today = new Date();
    const birth = new Date(dob);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  const fetchBrowse = useCallback(async () => {
    try {
      const res = await axios.get('/api/matching/browse');
      setAllProfiles((res.data.profiles || []).filter(p => p && p.first_name && p._id));
    } catch (err) {
      if (err.response?.status === 403) toast.error(err.response.data?.message || 'Profil non valide');
      setAllProfiles([]);
    }
  }, []);

  const fetchPosts = useCallback(async () => {
    try {
      const res = await axios.get('/api/posts');
      setPosts(res.data.posts || []);
    } catch { setPosts([]); }
  }, []);

  const fetchLikes = useCallback(async () => {
    try {
      const res = await axios.get('/api/matching/likes-received');
      setLikesReceived((res.data.profiles || []).filter(p => p && p.first_name));
    } catch { setLikesReceived([]); }
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchBrowse(), fetchPosts(), fetchLikes()]);
      setLoading(false);
    };
    load();
    const interval = setInterval(fetchLikes, 30000);
    return () => clearInterval(interval);
  }, [fetchBrowse, fetchPosts, fetchLikes]);

  const filteredProfiles = allProfiles.filter(p => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.first_name?.toLowerCase().includes(q) ||
      p.last_name?.toLowerCase().includes(q) ||
      p.city?.toLowerCase().includes(q) ||
      p.country?.toLowerCase().includes(q) ||
      p.profession?.toLowerCase().includes(q)
    );
  });

  const handleLike = async (profile, fromLikesTab = false) => {
    try {
      const res = await axios.post(`/api/matching/like/${profile._id}`);
      toast.success(res.data.isReciprocal ? 'Like réciproque !' : 'Profil liké !');
      setLikedIds(prev => new Set([...prev, profile._id]));
      if (fromLikesTab) {
        setLikesReceived(prev => prev.filter(p => p._id !== profile._id));
        refreshLikesCount();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur like');
    }
  };

  const handleSkip = async (profile) => {
    try { await axios.post(`/api/matching/skip/${profile._id}`); } catch {}
    setLikesReceived(prev => prev.filter(p => p._id !== profile._id));
    refreshLikesCount();
  };

  const handlePostLike = async (postId) => {
    try {
      const res = await axios.post(`/api/posts/${postId}/like`);
      setPosts(prev => prev.map(p =>
        p._id === postId ? { ...p, _likes: res.data.likes, _liked: res.data.liked } : p
      ));
    } catch {}
  };

  const handleDeletePost = async (postId) => {
    try {
      await axios.delete(`/api/posts/${postId}`);
      setPosts(prev => prev.filter(p => p._id !== postId));
      toast.success('Post supprimé');
    } catch {}
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!photoFile) return toast.error('Sélectionnez une photo');
    setPosting(true);
    try {
      const form = new FormData();
      form.append('photo', photoFile);
      form.append('caption', caption);
      const res = await axios.post('/api/posts', form);
      setPosts(prev => [res.data.post, ...prev]);
      setCaption('');
      setPhotoFile(null);
      setPhotoPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast.success('Photo publiée !');
    } catch (err) {
      console.error('Post error:', err.response?.data || err.message);
      toast.error('Erreur publication');
    }
    setPosting(false);
  };

  const targetGender = user?.gender === 'male' ? 'femmes' : 'hommes';

  if (loading) {
    return (
      <div className="match-page">
        <div className="loading-spinner">
          <div className="spinner" />
          <p>Chargement des profils...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="match-page">
      {/* Modal profil */}
      {selectedProfile && (
        <ProfileModal
          profile={selectedProfile}
          onClose={() => setSelectedProfile(null)}
          onLike={handleLike}
          liked={likedIds.has(selectedProfile._id)}
          currentUserId={user?.id || user?._id}
          calculateAge={calculateAge}
        />
      )}

      <div className="match-inner">
        {/* Onglets principaux */}
        <div className="match-tabs">
          <button className={`match-tab ${activeTab === 'likes' ? 'active' : ''}`} onClick={() => setActiveTab('likes')}>
            ❤️ Ils vous aiment
            {likesReceived.length > 0 && <span className="tab-badge">{likesReceived.length}</span>}
          </button>
          <button className={`match-tab ${activeTab === 'discover' ? 'active' : ''}`} onClick={() => setActiveTab('discover')}>
            🔍 Découvrir
          </button>
        </div>

        {/* ── Ils vous aiment ── */}
        {activeTab === 'likes' && (
          <div className="likes-section">
            <div className="section-header">
              <h2>Ces personnes vous ont liké</h2>
              <p>Likez-les en retour pour créer un match !</p>
            </div>
            {likesReceived.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">💝</div>
                <h3>Pas encore de likes</h3>
                <p>Découvrez des profils et likez-les !</p>
                <button onClick={() => setActiveTab('discover')} className="btn-primary-pill">Découvrir des profils</button>
              </div>
            ) : (
              <div className="likes-grid">
                {likesReceived.map(profile => (
                  <div key={profile._id} className="like-card">
                    <div className="like-card-img" onClick={() => setSelectedProfile(profile)}>
                      {profile.profile_picture_url && !imgErrors[profile._id]
                        ? <img src={profile.profile_picture_url} alt={profile.first_name} onError={() => onImgError(profile._id)} />
                        : <div className="like-card-placeholder">{profile.first_name?.[0]}{profile.last_name?.[0]}</div>}
                      <div className="like-card-gradient" />
                      <div className="like-card-info">
                        <h3>{profile.first_name}, {calculateAge(profile.date_of_birth)}</h3>
                        {profile.city && <p>📍 {profile.city}</p>}
                      </div>
                    </div>
                    <div className="like-card-actions">
                      <button className="lca-skip" onClick={() => handleSkip(profile)}>✕</button>
                      <button className="lca-like" onClick={() => handleLike(profile, true)}>❤</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Découvrir ── */}
        {activeTab === 'discover' && (
          <div className="discover-section">
            <div className="discover-subtabs">
              <button className={`discover-subtab ${discoverTab === 'profiles' ? 'active' : ''}`} onClick={() => setDiscoverTab('profiles')}>
                👥 Les {targetGender}
              </button>
              <button className={`discover-subtab ${discoverTab === 'publications' ? 'active' : ''}`} onClick={() => setDiscoverTab('publications')}>
                📸 Publications
              </button>
            </div>

            {/* Profils */}
            {discoverTab === 'profiles' && (
              <div className="browse-section">
                {!user?.is_verified ? (
                  <div className="empty-state">
                    <div className="empty-icon">📋</div>
                    <h3>Profil en attente de validation</h3>
                    <p>Votre profil doit être validé avant de pouvoir découvrir des profils.</p>
                    <button onClick={() => navigate('/user/profile')} className="btn-primary-pill">Voir mon profil</button>
                  </div>
                ) : (
                  <>
                    <div className="search-bar">
                      <span className="search-icon">🔍</span>
                      <input
                        type="text"
                        placeholder="Rechercher par nom, ville, métier..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="search-input"
                      />
                      {searchQuery && (
                        <button className="search-clear" onClick={() => setSearchQuery('')}>✕</button>
                      )}
                      <span className="search-count">{filteredProfiles.length}</span>
                    </div>

                    {filteredProfiles.length === 0 ? (
                      <div className="empty-state">
                        <div className="empty-icon">💔</div>
                        <h3>Aucun profil trouvé</h3>
                        <button onClick={() => setSearchQuery('')} className="btn-primary-pill">Réinitialiser</button>
                      </div>
                    ) : (
                      <div className="profiles-feed">
                        {filteredProfiles.map(profile => (
                          <div key={profile._id} className="profile-feed-card">
                            {/* Header cliquable */}
                            <div className="pfc-header" onClick={() => setSelectedProfile(profile)}>
                              <div className="pfc-avatar">
                                {profile.profile_picture_url && !imgErrors[profile._id]
                                  ? <img src={profile.profile_picture_url} alt={profile.first_name} onError={() => onImgError(profile._id)} />
                                  : <div className="pfc-avatar-placeholder">{profile.first_name?.[0]}{profile.last_name?.[0]}</div>}
                              </div>
                              <div className="pfc-identity">
                                <h3>{profile.first_name}{profile.last_name ? ` ${profile.last_name}` : ''}</h3>
                                <p>{calculateAge(profile.date_of_birth)} ans{profile.city ? ` · 📍 ${profile.city}` : ''}</p>
                              </div>
                              <span className="pfc-view-btn">Voir →</span>
                            </div>

                            {/* Photo principale cliquable */}
                            {profile.profile_picture_url && !imgErrors[profile._id] && (
                              <div className="pfc-photo" onClick={() => setSelectedProfile(profile)}>
                                <img src={profile.profile_picture_url} alt={profile.first_name} onError={() => onImgError(profile._id)} />
                              </div>
                            )}

                            {/* Badges */}
                            <div className="pfc-body">
                              <div className="pfc-badges">
                                {profile.profession && <span className="pfc-badge">💼 {profile.profession}</span>}
                                {profile.religion && <span className="pfc-badge">🙏 {profile.religion}</span>}
                                {profile.height_cm && <span className="pfc-badge">📏 {profile.height_cm} cm</span>}
                                {profile.education && <span className="pfc-badge">🎓 {profile.education}</span>}
                                <span className="pfc-badge">🚬 {profile.smoker ? 'Fumeur' : 'Non fumeur'}</span>
                                <span className="pfc-badge">🍖 {profile.halal ? 'Halal' : 'Non halal'}</span>
                              </div>
                              {profile.bio && <p className="pfc-bio">{profile.bio}</p>}
                            </div>

                            {/* Actions */}
                            <div className="pfc-actions">
                              <button className="pfc-profile-btn" onClick={() => setSelectedProfile(profile)}>
                                Voir le profil
                              </button>
                              <button
                                className={`pfc-like-btn ${likedIds.has(profile._id) ? 'liked' : ''}`}
                                onClick={() => handleLike(profile, false)}
                                disabled={likedIds.has(profile._id)}
                              >
                                {likedIds.has(profile._id) ? '✓ Liké' : '❤️ Liker'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Publications */}
            {discoverTab === 'publications' && (
              <div className="publications-section">
                {/* Formulaire */}
                <div className="post-create-card">
                  <div className="post-create-top">
                    <div className="pfc-avatar small">
                      {user?.profile_picture_url
                        ? <img src={user.profile_picture_url} alt="" />
                        : <div className="pfc-avatar-placeholder">{user?.first_name?.[0]}</div>}
                    </div>
                    <textarea
                      value={caption}
                      onChange={e => setCaption(e.target.value)}
                      placeholder="Partagez une photo..."
                      className="post-caption-input"
                      rows={2}
                    />
                  </div>
                  {photoPreview && (
                    <div className="post-preview">
                      <img src={photoPreview} alt="preview" />
                      <button className="post-preview-remove" onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}>✕</button>
                    </div>
                  )}
                  <div className="post-create-actions">
                    <button className="post-photo-btn" onClick={() => fileInputRef.current?.click()}>
                      📷 Photo
                    </button>
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} style={{ display: 'none' }} />
                    <button className="post-submit-btn" onClick={handlePostSubmit} disabled={posting || !photoFile}>
                      {posting ? 'Publication...' : 'Publier'}
                    </button>
                  </div>
                </div>

                {/* Feed posts */}
                <div className="profiles-feed">
                  {posts.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">📸</div>
                      <h3>Aucune publication</h3>
                      <p>Soyez le premier à publier une photo !</p>
                    </div>
                  ) : (
                    posts.map(post => (
                      <div key={post._id} className="profile-feed-card">
                        <div className="pfc-header" onClick={() => post.user_id && setSelectedProfile(post.user_id)}>
                          <div className="pfc-avatar">
                            {post.user_id?.profile_picture_url && !imgErrors[`post-${post._id}`]
                              ? <img src={post.user_id.profile_picture_url} alt="" onError={() => onImgError(`post-${post._id}`)} />
                              : <div className="pfc-avatar-placeholder">{post.user_id?.first_name?.[0]}</div>}
                          </div>
                          <div className="pfc-identity">
                            <h3>{post.user_id?.first_name} {post.user_id?.last_name}</h3>
                            <p>{new Date(post.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                          </div>
                          {post.user_id?._id === (user?.id || user?._id) && (
                            <button className="post-delete-btn" onClick={e => { e.stopPropagation(); handleDeletePost(post._id); }}>🗑️</button>
                          )}
                        </div>
                        <div className="pfc-photo">
                          {post.photo_url && !imgErrors[`photo-${post._id}`]
                            ? <img src={post.photo_url} alt="publication" onError={() => onImgError(`photo-${post._id}`)} />
                            : <div className="pfc-photo-placeholder">📷</div>}
                        </div>
                        {post.caption && <p className="pfc-bio" style={{ padding: '10px 16px' }}>{post.caption}</p>}
                        <div className="pfc-actions" style={{ borderTop: '1px solid #f1f5f9' }}>
                          <button className={`post-like-action ${post._liked ? 'liked' : ''}`} onClick={() => handlePostLike(post._id)}>
                            ❤️ {post._likes ?? post.likes?.length ?? 0} J'aime
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserMatch;
