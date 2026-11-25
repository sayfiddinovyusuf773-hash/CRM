import React from 'react';
import { Shield, User, Users, Lock, LogOut } from 'lucide-react';

export default function Navbar({ user, currentPage, setCurrentPage, onLogout }) {
  if (!user) return null;

  const canAccessRoles = user.role === 'ADMIN' || user.role === 'MANAGER';
  const canAccessSecurity = user.role === 'ADMIN' || user.role === 'MANAGER';

  const roleBadgeClass = {
    ADMIN: 'badge-admin',
    MANAGER: 'badge-manager',
    EMPLOYEE: 'badge-employee'
  }[user.role] || 'badge-employee';

  return (
    <header style={{
      backgroundColor: '#161E2E',
      borderBottom: '1px solid #1E293B',
      position: 'sticky',
      top: 0,
      zIndex: 40
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '0.875rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            backgroundColor: '#3B82F6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)'
          }}>
            <Shield size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{
                fontSize: '1.15rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
                color: '#F1F5F9'
              }}>FINORA</span>
              <span style={{
                fontSize: '0.65rem',
                padding: '0.1rem 0.4rem',
                borderRadius: '4px',
                backgroundColor: 'rgba(59, 130, 246, 0.15)',
                color: '#60A5FA',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                fontWeight: 600
              }}>ENTERPRISE</span>
            </div>
            <p style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '-2px' }}>
              Authentication & Access Management
            </p>
          </div>
        </div>

        {/* Navigation Tabs (Only Allowed Pages) */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => setCurrentPage('profile')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 0.875rem',
              fontSize: '0.85rem',
              fontWeight: 500,
              borderRadius: '6px',
              border: currentPage === 'profile' ? '1px solid #3B82F6' : '1px solid transparent',
              backgroundColor: currentPage === 'profile' ? 'rgba(59, 130, 246, 0.12)' : 'transparent',
              color: currentPage === 'profile' ? '#F1F5F9' : '#94A3B8',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <User size={16} />
            Mening profilim
          </button>

          {canAccessRoles && (
            <button
              type="button"
              onClick={() => setCurrentPage('roles')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 0.875rem',
                fontSize: '0.85rem',
                fontWeight: 500,
                borderRadius: '6px',
                border: currentPage === 'roles' ? '1px solid #3B82F6' : '1px solid transparent',
                backgroundColor: currentPage === 'roles' ? 'rgba(59, 130, 246, 0.12)' : 'transparent',
                color: currentPage === 'roles' ? '#F1F5F9' : '#94A3B8',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <Users size={16} />
              Role Management
            </button>
          )}

          {canAccessSecurity && (
            <button
              type="button"
              onClick={() => setCurrentPage('access-control')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 0.875rem',
                fontSize: '0.85rem',
                fontWeight: 500,
                borderRadius: '6px',
                border: currentPage === 'access-control' ? '1px solid #3B82F6' : '1px solid transparent',
                backgroundColor: currentPage === 'access-control' ? 'rgba(59, 130, 246, 0.12)' : 'transparent',
                color: currentPage === 'access-control' ? '#F1F5F9' : '#94A3B8',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <Lock size={16} />
              Access Control
            </button>
          )}
        </nav>

        {/* User Identity & Logout Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#F1F5F9' }}>
                {user.first_name} {user.last_name}
              </span>
              <span className={`badge ${roleBadgeClass}`}>
                {user.role}
              </span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{user.email}</span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="FINORA tizimidan xavfsiz chiqish"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.375rem',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              color: '#F87171',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              padding: '0.45rem 0.75rem',
              borderRadius: '6px',
              fontSize: '0.8125rem',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.18s ease'
            }}
          >
            <LogOut size={15} />
            Chiqish
          </button>
        </div>
      </div>
    </header>
  );
}
