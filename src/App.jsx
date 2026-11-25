import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import LoginPage from './pages/Login/LoginPage.jsx';
import RegisterPage from './pages/Register/RegisterPage.jsx';
import ForgotPasswordPage from './pages/ForgotPassword/ForgotPasswordPage.jsx';
import ProfilePage from './pages/Profile/ProfilePage.jsx';
import RoleManagementPage from './pages/RoleManagement/RoleManagementPage.jsx';
import AccessControlPage from './pages/AccessControl/AccessControlPage.jsx';
import { getStoredUser, isAuthenticated, clearAuthSession } from './utils/auth.js';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState(getStoredUser());
  const [currentPage, setCurrentPage] = useState('login');

  useEffect(() => {
    // Initial page assignment based on auth state
    if (isAuthenticated()) {
      setCurrentUser(getStoredUser());
      setCurrentPage('profile');
    } else {
      setCurrentPage('login');
    }

    const handleAuthLogout = () => {
      setCurrentUser(null);
      setCurrentPage('login');
    };

    window.addEventListener('finora-auth-logout', handleAuthLogout);
    return () => window.removeEventListener('finora-auth-logout', handleAuthLogout);
  }, []);

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    // Redirect to profile
    setCurrentPage('profile');
  };

  const handleLogout = async () => {
    await clearAuthSession();
    setCurrentUser(null);
    setCurrentPage('login');
  };

  const handleUserUpdated = (updatedUser) => {
    setCurrentUser(updatedUser);
    localStorage.setItem('finora_user', JSON.stringify(updatedUser));
  };

  // If user is not authenticated, render Auth Pages
  if (!currentUser || !isAuthenticated()) {
    if (currentPage === 'register') {
      return (
        <RegisterPage
          onLoginSuccess={handleLoginSuccess}
          navigateTo={(page) => setCurrentPage(page)}
        />
      );
    }
    if (currentPage === 'forgot-password') {
      return (
        <ForgotPasswordPage
          navigateTo={(page) => setCurrentPage(page)}
        />
      );
    }
    // Default to Login
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        navigateTo={(page) => setCurrentPage(page)}
      />
    );
  }

  // Guard for Role Management and Access Control
  const canAccessRoles = currentUser.role === 'ADMIN' || currentUser.role === 'MANAGER';
  const canAccessSecurity = currentUser.role === 'ADMIN' || currentUser.role === 'MANAGER';

  return (
    <div className="finora-app-container">
      {/* Global Header */}
      <Navbar
        user={currentUser}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="finora-main-content">
        {currentPage === 'profile' && (
          <ProfilePage
            user={currentUser}
            onUserUpdated={handleUserUpdated}
          />
        )}

        {currentPage === 'roles' && (
          canAccessRoles ? (
            <RoleManagementPage user={currentUser} />
          ) : (
            <AccessDeniedBanner onBack={() => setCurrentPage('profile')} />
          )
        )}

        {currentPage === 'access-control' && (
          canAccessSecurity ? (
            <AccessControlPage user={currentUser} />
          ) : (
            <AccessDeniedBanner onBack={() => setCurrentPage('profile')} />
          )
        )}
      </main>
    </div>
  );
}

function AccessDeniedBanner({ onBack }) {
  return (
    <div className="finora-card animate-fade-in" style={{
      maxWidth: '560px',
      margin: '3rem auto',
      textAlign: 'center',
      padding: '3rem 2rem'
    }}>
      <div style={{
        width: '56px',
        height: '56px',
        borderRadius: '12px',
        backgroundColor: 'rgba(239, 68, 68, 0.12)',
        color: '#F87171',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '1.25rem'
      }}>
        <ShieldAlert size={28} />
      </div>

      <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '0.5rem' }}>
        403 — Ruxsat etilmagan
      </h2>
      <p style={{ fontSize: '0.875rem', color: '#94A3B8', marginBottom: '1.5rem', lineHeight: 1.5 }}>
        Sizning profilingiz (EMPLOYEE) ushbu sahifaga kirish vakolatiga ega emas. Ushbu bo'lim faqat FINORA Administrator va Menejerlari uchun ajratilgan.
      </p>

      <button
        type="button"
        onClick={onBack}
        className="btn-primary"
      >
        <ArrowLeft size={16} />
        Mening profilimga qaytish
      </button>
    </div>
  );
}
