import React, { useState } from 'react';
import { Shield, Eye, EyeOff, Lock, Mail, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { api } from '../../services/api.js';
import { setAuthSession } from '../../utils/auth.js';

export default function LoginPage({ onLoginSuccess, navigateTo }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !password) {
      setError('Iltimos, email va parolni to\'liq kiriting.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/login', { email, password });

      if (res.success && res.data) {
        setSuccess('Muvaffaqiyatli autentifikatsiya qilindi. Tizimga yo\'naltirilmoqda...');
        setAuthSession(res.data.user, res.data.accessToken, res.data.refreshToken);

        setTimeout(() => {
          onLoginSuccess(res.data.user);
        }, 500);
      }
    } catch (err) {
      setError(err.message || 'Kirishda xatolik yuz berdi. Email yoki parol noto\'g\'ri.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem',
      backgroundColor: '#0B0F19'
    }}>
      <div className="finora-card animate-fade-in" style={{
        maxWidth: '440px',
        width: '100%',
        padding: '2.25rem 2rem',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)'
      }}>
        {/* FINORA Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '10px',
            backgroundColor: '#3B82F6',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            boxShadow: '0 4px 14px rgba(59, 130, 246, 0.35)',
            marginBottom: '1rem'
          }}>
            <Shield size={26} />
          </div>

          <h1 style={{
            fontSize: '1.5rem',
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: '#F1F5F9',
            marginBottom: '0.35rem'
          }}>
            FINORA
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#94A3B8' }}>
            Enterprise Authentication & Access Management
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>{error}</div>
          </div>
        )}

        {/* Success Alert */}
        {success && (
          <div className="alert alert-success">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>{success}</div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Korporativ Email</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748B'
              }} />
              <input
                id="login-email"
                type="email"
                className="form-input"
                style={{ paddingLeft: '38px' }}
                placeholder="nomi@finora.io"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="login-password">Parol</label>
              <button
                type="button"
                onClick={() => navigateTo('forgot-password')}
                className="btn-ghost"
                style={{ padding: '0 4px', fontSize: '0.75rem', color: '#3B82F6' }}
              >
                Parolni unutdingizmi?
              </button>
            </div>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748B'
              }} />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                style={{ paddingLeft: '38px', paddingRight: '40px' }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  padding: '4px'
                }}
                title={showPassword ? 'Parolni yashirish' : 'Parolni ko\'rsatish'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn-primary"
            style={{ width: '100%', marginTop: '0.75rem', padding: '0.75rem' }}
            disabled={loading}
          >
            {loading ? 'Tekshirilmoqda...' : 'Tizimga kirish'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        {/* Link to Register */}
        <div style={{ textAlign: 'center', marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #1E293B' }}>
          <p style={{ fontSize: '0.85rem', color: '#94A3B8' }}>
            Hisobingiz mavjud emasmi?{' '}
            <button
              type="button"
              onClick={() => navigateTo('register')}
              style={{
                background: 'none',
                border: 'none',
                color: '#3B82F6',
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: '0.85rem',
                textDecoration: 'underline'
              }}
            >
              Ro'yxatdan o'tish
            </button>
          </p>
        </div>

        {/* Quick Demo Credentials Assistant */}
        <div style={{
          marginTop: '1.5rem',
          padding: '0.875rem',
          borderRadius: '8px',
          backgroundColor: '#0B0F19',
          border: '1px solid #1E293B'
        }}>
          <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94A3B8', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Tezkor test hisoblari:
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <button
              type="button"
              onClick={() => handleDemoFill('admin@finora.io', 'FinoraAdmin2026!')}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0.35rem 0.6rem',
                fontSize: '0.75rem',
                backgroundColor: 'rgba(59, 130, 246, 0.08)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                borderRadius: '4px',
                color: '#93C5FD',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <span><strong>ADMIN:</strong> admin@finora.io</span>
              <span style={{ color: '#64748B' }}>To'liq boshqaruv</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('manager@finora.io', 'FinoraManager2026!')}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0.35rem 0.6rem',
                fontSize: '0.75rem',
                backgroundColor: 'rgba(139, 92, 246, 0.08)',
                border: '1px solid rgba(139, 92, 246, 0.2)',
                borderRadius: '4px',
                color: '#C4B5FD',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <span><strong>MANAGER:</strong> manager@finora.io</span>
              <span style={{ color: '#64748B' }}>Cheklangan nazorat</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('employee@finora.io', 'FinoraEmployee2026!')}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0.35rem 0.6rem',
                fontSize: '0.75rem',
                backgroundColor: 'rgba(148, 163, 184, 0.08)',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                borderRadius: '4px',
                color: '#CBD5E1',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <span><strong>EMPLOYEE:</strong> employee@finora.io</span>
              <span style={{ color: '#64748B' }}>Shaxsiy profil</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
