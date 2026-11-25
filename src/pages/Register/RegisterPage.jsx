import React, { useState } from 'react';
import { Shield, Eye, EyeOff, Lock, Mail, User, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { api } from '../../services/api.js';
import { setAuthSession } from '../../utils/auth.js';

export default function RegisterPage({ onLoginSuccess, navigateTo }) {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    confirm_password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.first_name.trim().length < 2) {
      setError('Ism kamida 2 ta belgidan iborat bo\'lishi shart.');
      return;
    }
    if (formData.last_name.trim().length < 2) {
      setError('Familiya kamida 2 ta belgidan iborat bo\'lishi shart.');
      return;
    }
    if (!formData.email.includes('@')) {
      setError('Yaroqli email manzilini kiriting.');
      return;
    }
    if (formData.password.length < 8) {
      setError('Parol kamida 8 ta belgidan iborat bo\'lishi kerak.');
      return;
    }
    if (formData.password !== formData.confirm_password) {
      setError('Kiritilgan parollar bir-biriga mos kelmadi.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/register', {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        password: formData.password
      });

      if (res.success && res.data) {
        setSuccess('FINORA tizimida ro\'yxatdan o\'tish muvaffaqiyatli yakunlandi!');
        setAuthSession(res.data.user, res.data.accessToken, res.data.refreshToken);

        setTimeout(() => {
          onLoginSuccess(res.data.user);
        }, 600);
      }
    } catch (err) {
      setError(err.message || 'Ro\'yxatdan o\'tishda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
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
        maxWidth: '480px',
        width: '100%',
        padding: '2.25rem 2rem',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)'
      }}>
        {/* FINORA Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '10px',
            backgroundColor: '#3B82F6',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            boxShadow: '0 4px 14px rgba(59, 130, 246, 0.35)',
            marginBottom: '0.75rem'
          }}>
            <Shield size={24} />
          </div>

          <h1 style={{
            fontSize: '1.35rem',
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: '#F1F5F9',
            marginBottom: '0.25rem'
          }}>
            FINORA — Ro'yxatdan o'tish
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#94A3B8' }}>
            Yangi korporativ hisob yaratish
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
          {/* First & Last Name */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="first_name">Ism</label>
              <div style={{ position: 'relative' }}>
                <User size={15} style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748B'
                }} />
                <input
                  id="first_name"
                  name="first_name"
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '36px' }}
                  placeholder="Ali"
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="last_name">Familiya</label>
              <input
                id="last_name"
                name="last_name"
                type="text"
                className="form-input"
                placeholder="Valiyev"
                value={formData.last_name}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Email */}
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email manzil</label>
            <div style={{ position: 'relative' }}>
              <Mail size={15} style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748B'
              }} />
              <input
                id="email"
                name="email"
                type="email"
                className="form-input"
                style={{ paddingLeft: '36px' }}
                placeholder="ali.valiyev@finora.io"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Password */}
          <div className="form-group">
            <label className="form-label" htmlFor="password">Parol (kamida 8 belgi, harf va raqam)</label>
            <div style={{ position: 'relative' }}>
              <Lock size={15} style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748B'
              }} />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                style={{ paddingLeft: '36px', paddingRight: '38px' }}
                placeholder="Kamida 8 ta belgi"
                value={formData.password}
                onChange={handleChange}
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
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="form-group">
            <label className="form-label" htmlFor="confirm_password">Parolni tasdiqlash</label>
            <div style={{ position: 'relative' }}>
              <Lock size={15} style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748B'
              }} />
              <input
                id="confirm_password"
                name="confirm_password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                style={{ paddingLeft: '36px' }}
                placeholder="Parolni qayta kiriting"
                value={formData.confirm_password}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="btn-primary"
            style={{ width: '100%', marginTop: '0.75rem', padding: '0.75rem' }}
            disabled={loading}
          >
            {loading ? 'Yaratilmoqda...' : 'Ro\'yxatdan o\'tish'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        {/* Back to Login */}
        <div style={{ textAlign: 'center', marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #1E293B' }}>
          <p style={{ fontSize: '0.85rem', color: '#94A3B8' }}>
            Hisobingiz bormi?{' '}
            <button
              type="button"
              onClick={() => navigateTo('login')}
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
              Kirish sahifasiga qaytish
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
