import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useAdminAuth } from '../context/AdminAuthContext';
import stom from '../assets/stom.PNG';
import './AdminLayout.css';

const AdminLayout = ({ children }) => {
  const { logout, user, isSuperAdmin, refreshUser } = useAdminAuth();
  const [bootstrapping, setBootstrapping] = useState(false);

  const handleBootstrap = async () => {
    setBootstrapping(true);
    try {
      const res = await axios.post('/api/admin/bootstrap-super-admin');
      toast.success(res.data.message);
      await refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur bootstrap');
    } finally {
      setBootstrapping(false);
    }
  };
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const allMenuItems = [
    { path: '/', icon: '📊', label: 'Dashboard', exact: true },
    { path: '/validations', icon: '⚡', label: 'Validations' },
    { path: '/users', icon: '👥', label: 'Utilisateurs' },
    { path: '/matchmaking', icon: '💕', label: 'Matchmaking' },
    { path: '/statistics', icon: '📈', label: 'Statistiques' },
    { path: '/admins', icon: '🛡️', label: 'Administrateurs', superAdminOnly: true },
  ];

  const menuItems = allMenuItems.filter(item => !item.superAdminOnly || isSuperAdmin);

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <img src={stom} alt="Storm Connect" className="logo-icon-img" />
            <span className="logo-text">Admin Panel</span>
          </div>
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? '←' : '→'}
          </button>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
              onClick={() => !sidebarOpen && setSidebarOpen(true)}
            >
              <span className="nav-icon">{item.icon}</span>
              {sidebarOpen && <span className="nav-label">{item.label}</span>}
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="admin-info">
            {sidebarOpen && (
              <>
                <div className="admin-avatar">
                  {user?.first_name?.[0] || 'A'}
                </div>
                <div className="admin-details">
                  <div className="admin-name">{user?.first_name} {user?.last_name}</div>
                  <div className="admin-role">{isSuperAdmin ? 'Super Admin' : 'Administrateur'}</div>
                </div>
              </>
            )}
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <span className="logout-icon">🚪</span>
            {sidebarOpen && <span>Déconnexion</span>}
          </button>
        </div>
      </aside>

      <main className="admin-main">
        {!isSuperAdmin && (
          <div className="bootstrap-banner">
            <span>⚠️ Aucun super administrateur configuré. Voulez-vous devenir super admin ?</span>
            <button
              className="bootstrap-banner-btn"
              onClick={handleBootstrap}
              disabled={bootstrapping}
            >
              {bootstrapping ? 'En cours...' : 'Me promouvoir Super Admin'}
            </button>
          </div>
        )}
        <div className="admin-content">
          {children}
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
