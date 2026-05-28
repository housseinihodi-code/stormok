import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import './index.css';
import App from './App';

// Envoyer les requêtes API directement vers le serveur (évite les soucis de proxy)
if (process.env.REACT_APP_API_URL) {
  axios.defaults.baseURL = process.env.REACT_APP_API_URL;
}

// Configuration automatique du token JWT
const token = localStorage.getItem('token');
if (token) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

// Intercepteur pour gérer automatiquement les erreurs 401 (session expirée)
let isLoggingOut = false;

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    // 401 avec un token en localStorage = session expirée ou token invalide → déconnecter
    const hasToken = !!localStorage.getItem('token');
    const url = error.config?.url || '';
    const isPublicAuth = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/forgot-password');
    if (error.response?.status === 401 && !isLoggingOut && hasToken && !isPublicAuth) {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
      window.dispatchEvent(new CustomEvent('session-expired'));
      isLoggingOut = true;
    }
    return Promise.reject(error);
  }
);

const muiTheme = createTheme({
  palette: { mode: 'light', primary: { main: '#667eea' }, secondary: { main: '#764ba2' } },
});

// Enregistrement du Service Worker (PWA) — production uniquement
if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => console.log('✅ Service Worker enregistré:', reg.scope))
      .catch((err) => console.warn('Service Worker non enregistré:', err));
  });
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ThemeProvider theme={muiTheme}>
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
