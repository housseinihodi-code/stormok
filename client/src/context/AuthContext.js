import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [likesReceivedCount, setLikesReceivedCount] = useState(0);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  const refreshLikesCount = async () => {
    try {
      const response = await axios.get('/api/matching/likes-received-count');
      setLikesReceivedCount(response.data.count || 0);
    } catch (error) {
      setLikesReceivedCount(0);
    }
  };

  const refreshUnreadCount = async () => {
    try {
      const response = await axios.get('/api/matching/unread-count');
      setUnreadMessagesCount(response.data.count || 0);
    } catch (error) {
      setUnreadMessagesCount(0);
    }
  };

  const refreshNotificationsCount = async () => {
    try {
      const response = await axios.get('/api/notifications/unread-count');
      setUnreadNotificationsCount(response.data.count || 0);
    } catch (error) {
      setUnreadNotificationsCount(0);
    }
  };

  // Vérifie si l'utilisateur est déjà connecté et valide le token
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedUser) {
        try {
          // Configure axios avec le token existant
          axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;

          // Teste la validité du token en faisant une requête simple
          const response = await axios.get('/api/auth/me');

          if (response.status === 200) {
            // Use fresh data from /me (includes gender, is_verified, etc.)
            const freshUser = response.data.user || JSON.parse(storedUser);
            const mergedUser = { ...JSON.parse(storedUser), ...freshUser };
            setUser(mergedUser);
            localStorage.setItem('user', JSON.stringify(mergedUser));
            await Promise.all([refreshLikesCount(), refreshUnreadCount(), refreshNotificationsCount()]);
          } else {
            // Token invalide, nettoie le localStorage
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            delete axios.defaults.headers.common['Authorization'];
          }
        } catch (error) {
          // Token invalide ou erreur réseau, nettoie le localStorage
          console.log('Token invalide, nettoyage du localStorage');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          delete axios.defaults.headers.common['Authorization'];
        }
      }

      setLoading(false);
    };

    initAuth();
  }, []);

  // Fonction d'inscription
  const register = async (formData) => {
    setLoading(true);
    try {
      const response = await axios.post('/api/auth/register', formData);

      const data = response.data;
      console.log('API register response:', data);

      if (response.status === 201 || response.status === 200) {
        // Stocke le token et les infos utilisateur localement
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        // Configure axios avec le nouveau token
        axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
        setUser(data.user);
        await Promise.all([refreshLikesCount(), refreshUnreadCount(), refreshNotificationsCount()]);
        console.log('User registered and set:', data.user);
        return { success: true, user: data.user };
      } else {
        return { success: false, error: data.error || data.message || 'Erreur lors de l\'inscription', stack: data.stack };
      }
    } catch (error) {
      const message = error.response?.data?.message || error.response?.data?.error || 'Erreur serveur';
      console.error('Erreur fetch register:', error.response?.status, message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    setLoading(true);
    try {
      const response = await axios.post('/api/auth/login', { email, password });
      const data = response.data;
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      // Configure axios avec le nouveau token
      axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
      setUser(data.user);
      await Promise.all([refreshLikesCount(), refreshUnreadCount(), refreshNotificationsCount()]);
      console.log('✅ Utilisateur connect\u00e9:', data.user.email);
      return { success: true, user: data.user };
    } catch (error) {
      const message = error.response?.data?.error || error.response?.data?.message || 'Erreur serveur';
      console.error('Erreur login:', error.response?.status, message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    // Supprime le token d'axios
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
    setLikesReceivedCount(0);
    setUnreadMessagesCount(0);
    setUnreadNotificationsCount(0);
  };

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'admin';
  const isGuardian = user?.role === 'guardian';

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      register,
      login,
      logout,
      isAuthenticated,
      isAdmin,
      isGuardian,
      likesReceivedCount,
      unreadMessagesCount,
      unreadNotificationsCount,
      refreshLikesCount,
      refreshUnreadCount,
      refreshNotificationsCount
    }}>
      {children}
    </AuthContext.Provider>
  );
};