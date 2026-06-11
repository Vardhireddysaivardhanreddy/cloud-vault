import React, { useState, useEffect } from 'react';
import authService from './services/AuthService';
import cloudWatchService from './services/CloudWatchService';
import AuthScreen from './components/AuthScreen';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import ToastContainer from './components/Toast';

export default function App() {
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    if (authService.isAuthenticated()) {
      setUser(authService.getCurrentUser());
    }
    setLoading(false);
  }, []);

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    cloudWatchService.info('USER_LOGOUT', { email: user?.email });
    authService.logout();
    setUser(null);
    setSearchQuery('');
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-dark)'
      }}>
        <div style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
          Loading CloudVault...
        </div>
      </div>
    );
  }

  // Show auth screen if not logged in
  if (!user) {
    return (
      <>
        <AuthScreen onLogin={handleLogin} />
        <ToastContainer />
      </>
    );
  }

  // Main app layout
  return (
    <div className="app-layout">
      <Header
        user={user}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onLogout={handleLogout}
      />
      <Dashboard searchQuery={searchQuery} />
      <ToastContainer />
    </div>
  );
}
