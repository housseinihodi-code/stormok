import React, { useEffect, useState } from 'react';
import axios from 'axios';
import AdminLayout from '../components/AdminLayout';
import { toast } from 'react-toastify';
import './Global.css';
import './Admins.css';

const emptyForm = {
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  password_confirm: '',
  is_active: true,
  is_super_admin: false,
};

const Admins = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/admin/admins');
      setAdmins(res.data.admins || []);
    } catch (error) {
      toast.error('Erreur lors du chargement des administrateurs');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (id) => {
    try {
      const res = await axios.post(`/api/admin/admins/${id}/toggle-active`);
      toast.success(res.data.message);
      fetchAdmins();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur lors de la modification');
    }
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (form.password !== form.password_confirm) {
      setFormError('Les mots de passe ne correspondent pas');
      return;
    }
    try {
      setFormLoading(true);
      await axios.post('/api/admin/admins', form);
      toast.success('Administrateur créé avec succès');
      setShowModal(false);
      setForm(emptyForm);
      fetchAdmins();
    } catch (error) {
      setFormError(error.response?.data?.message || 'Erreur lors de la création');
    } finally {
      setFormLoading(false);
    }
  };

  const filtered = admins.filter((a) => {
    const q = searchTerm.toLowerCase();
    return (
      a.first_name?.toLowerCase().includes(q) ||
      a.last_name?.toLowerCase().includes(q) ||
      a.email?.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <AdminLayout>
        <div className="admin-loading">
          <div className="spinner"></div>
          <p>Chargement...</p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="admin-admins">
        <div className="admin-page-header admins-header">
          <div>
            <h1>🛡️ Gestion des Administrateurs</h1>
            <p className="admin-page-subtitle">
              Créer et gérer les comptes administrateurs du panel
            </p>
          </div>
          <button
            className="admin-btn admin-btn-primary"
            onClick={() => { setShowModal(true); setFormError(''); setForm(emptyForm); }}
          >
            + Créer un administrateur
          </button>
        </div>

        <div className="admin-card">
          <div className="filters-row">
            <div className="search-box">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder="Rechercher un administrateur..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>
          </div>
        </div>

        <div className="admin-card">
          <h2>Liste des administrateurs ({filtered.length})</h2>
          {filtered.length === 0 ? (
            <div className="admin-empty-state">
              <div className="admin-empty-icon">🛡️</div>
              <h3>Aucun administrateur trouvé</h3>
              <p>Créez le premier administrateur avec le bouton ci-dessus</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nom</th>
                    <th>Prénom</th>
                    <th>Email</th>
                    <th>Rôle</th>
                    <th>Statut</th>
                    <th>Créé le</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((admin) => (
                    <tr key={admin._id}>
                      <td><strong>{admin.last_name || '—'}</strong></td>
                      <td>{admin.first_name}</td>
                      <td>{admin.email}</td>
                      <td>
                        {admin.is_super_admin ? (
                          <span className="admin-badge admin-badge-warning">⭐ Super Admin</span>
                        ) : (
                          <span className="admin-badge">Admin</span>
                        )}
                      </td>
                      <td>
                        {admin.is_active ? (
                          <span className="admin-badge admin-badge-success">Actif</span>
                        ) : (
                          <span className="admin-badge admin-badge-danger">Inactif</span>
                        )}
                      </td>
                      <td>{new Date(admin.createdAt).toLocaleDateString('fr-FR')}</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            onClick={() => handleToggleActive(admin._id)}
                            className={`admin-btn ${admin.is_active ? 'admin-btn-danger' : 'admin-btn-success'}`}
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                          >
                            {admin.is_active ? 'Désactiver' : 'Activer'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal création administrateur */}
      {showModal && (
        <div className="admins-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admins-modal" onClick={(e) => e.stopPropagation()}>
            <div className="details-header">
              <h2>Créer un administrateur</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>

            {formError && (
              <div className="admins-form-error">{formError}</div>
            )}

            <form onSubmit={handleSubmit} className="admins-form">
              <div className="admins-form-row">
                <div className="admins-form-group">
                  <label>Nom</label>
                  <input
                    type="text"
                    name="last_name"
                    value={form.last_name}
                    onChange={handleFormChange}
                    placeholder="Nom de famille"
                  />
                </div>
                <div className="admins-form-group">
                  <label>Prénom *</label>
                  <input
                    type="text"
                    name="first_name"
                    value={form.first_name}
                    onChange={handleFormChange}
                    placeholder="Prénom"
                    required
                  />
                </div>
              </div>

              <div className="admins-form-group">
                <label>Email *</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleFormChange}
                  placeholder="email@exemple.com"
                  required
                />
              </div>

              <div className="admins-form-row">
                <div className="admins-form-group">
                  <label>Mot de passe *</label>
                  <input
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={handleFormChange}
                    placeholder="Mot de passe"
                    required
                  />
                </div>
                <div className="admins-form-group">
                  <label>Confirmation *</label>
                  <input
                    type="password"
                    name="password_confirm"
                    value={form.password_confirm}
                    onChange={handleFormChange}
                    placeholder="Confirmer le mot de passe"
                    required
                  />
                </div>
              </div>

              <div className="admins-form-check">
                <input
                  type="checkbox"
                  name="is_active"
                  id="is_active"
                  checked={form.is_active}
                  onChange={handleFormChange}
                />
                <label htmlFor="is_active">Compte actif</label>
              </div>

              <div className="admins-form-check admins-form-check--super">
                <input
                  type="checkbox"
                  name="is_super_admin"
                  id="is_super_admin"
                  checked={form.is_super_admin}
                  onChange={handleFormChange}
                />
                <label htmlFor="is_super_admin">
                  ⭐ Super Administrateur
                  <span className="admins-form-check-hint">Accès à la gestion des administrateurs</span>
                </label>
              </div>

              <div className="admins-form-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  disabled={formLoading}
                >
                  {formLoading ? 'Création...' : 'Créer l\'administrateur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default Admins;
