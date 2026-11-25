import React, { useState } from 'react';
import { Shield, KeyRound, Mail, Lock, AlertCircle, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import { api } from '../../services/api.js';

export default function ForgotPasswordPage({ navigateTo }) {
  const [step, setStep] = useState(1); // 1 = Request, 2 = Set New Password
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Step 1: Request Reset
  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email) {
      setError('Email manzilini kiritish majburiy.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/forgot-password', { email });

      if (res.success) {
        setSuccess('Parolni tiklash so\'rovi qabul qilindi. 15 daqiqalik bir martalik xavfsiz token yaratildi.');
        if (res.data?.resetToken) {
          setResetToken(res.data.resetToken);
        }
        setStep(2);
      }
    } catch (err) {
      setError(err.message || 'Parolni tiklash so\'rovida xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Apply New Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!resetToken) {
      setError('Tiklash tokeni kiritilmadi.');
      return;
    }

    if (newPassword.length < 8) {
      setError('Yangi parol kamida 8 ta belgidan iborat bo\'lishi shart.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Parollar bir-biriga mos kelmadi.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/reset-password', {
        token: resetToken,
        newPassword
      });

      if (res.success) {
        setSuccess('Parolingiz muvaffaqiyatli yangilandi! Endi yangi parol bilan tizimga kirishingiz mumkin.');
        setTimeout(() => {
          navigateTo('login');
        }, 1800);
      }
    } catch (err) {
      setError(err.message || 'Parolni yangilashda xatolik yuz berdi.');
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
        maxWidth: '440px',
        width: '100%',
        padding: '2.25rem 2rem',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)'
      }}>
        {/* Header */}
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
            <KeyRound size={22} />
          </div>

          <h1 style={{
            fontSize: '1.35rem',
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: '#F1F5F9',
            marginBottom: '0.25rem'
          }}>
            FINORA — Parolni tiklash
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#94A3B8' }}>
            {step === 1 ? 'Hisobingizga biriktirilgan emailni kiriting' : 'Bir martalik token orqali yangi parol o\'rnating'}
          </p>
        </div>

        {/* Alerts */}
        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>{error}</div>
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>{success}</div>
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleRequestReset}>
            <div className="form-group">
              <label className="form-label" htmlFor="forgot-email">Email manzil</label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748B'
                }} />
                <input
                  id="forgot-email"
                  type="email"
                  className="form-input"
                  style={{ paddingLeft: '36px' }}
                  placeholder="nomi@finora.io"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', marginTop: '0.75rem', padding: '0.75rem' }}
              disabled={loading}
            >
              {loading ? 'So\'rov tekshirilmoqda...' : 'Tiklash kodini olish'}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword}>
            {/* Reset Token Input */}
            <div className="form-group">
              <label className="form-label" htmlFor="reset-token">
                Bir martalik tiklash tokeni (15 daqiqa)
              </label>
              <input
                id="reset-token"
                type="text"
                className="form-input"
                style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem' }}
                placeholder="64-belgili token"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                required
              />
            </div>

            {/* New Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="new-password">Yangi parol (kamida 8 belgi)</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748B'
                }} />
                <input
                  id="new-password"
                  type="password"
                  className="form-input"
                  style={{ paddingLeft: '36px' }}
                  placeholder="Kamida 8 ta belgi"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Confirm New Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="confirm-new-password">Yangi parolni tasdiqlash</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748B'
                }} />
                <input
                  id="confirm-new-password"
                  type="password"
                  className="form-input"
                  style={{ paddingLeft: '36px' }}
                  placeholder="Parolni qayta kiriting"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', marginTop: '0.75rem', padding: '0.75rem' }}
              disabled={loading}
            >
              {loading ? 'Parol yangilanmoqda...' : 'Yangi parolni o\'rnatish'}
              {!loading && <ArrowRight size={16} />}
            </button>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="btn-ghost"
              style={{ width: '100%', marginTop: '0.5rem', fontSize: '0.8rem' }}
            >
              Emailni qayta kiritish
            </button>
          </form>
        )}

        {/* Back to Login */}
        <div style={{ textAlign: 'center', marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #1E293B' }}>
          <button
            type="button"
            onClick={() => navigateTo('login')}
            className="btn-ghost"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.375rem',
              color: '#3B82F6',
              fontSize: '0.85rem',
              fontWeight: 500
            }}
          >
            <ArrowLeft size={15} />
            Kirish sahifasiga qaytish
          </button>
        </div>
      </div>
    </div>
  );
}
