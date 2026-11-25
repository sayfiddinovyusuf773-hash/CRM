import React, { useState, useEffect } from 'react';
import { User, Mail, Shield, KeyRound, CheckCircle2, AlertCircle, Save, Lock, Clock } from 'lucide-react';
import { api } from '../../services/api.js';

export default function ProfilePage({ user, onUserUpdated }) {
  const [profileData, setProfileData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    email: user?.email || '',
    role: user?.role || '',
    status: user?.status || 'active',
    created_at: user?.created_at || ''
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [userPermissions, setUserPermissions] = useState([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    loadFullProfile();
  }, []);

  const loadFullProfile = async () => {
    try {
      const res = await api.get('/profile');
      if (res.success && res.data) {
        setProfileData(res.data.user);
        setUserPermissions(res.data.permissions || []);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });

    if (profileData.first_name.trim().length < 2 || profileData.last_name.trim().length < 2) {
      setProfileMsg({ type: 'error', text: 'Ism va familiya kamida 2 ta belgidan iborat bo\'lishi kerak.' });
      return;
    }

    try {
      setProfileLoading(true);
      const res = await api.put('/profile', {
        first_name: profileData.first_name,
        last_name: profileData.last_name
      });

      if (res.success && res.data) {
        setProfileMsg({ type: 'success', text: 'Profil ma\'lumotlari muvaffaqiyatli saqlandi!' });
        onUserUpdated(res.data.user);
      }
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message || 'Profilni yangilashda xatolik yuz berdi.' });
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });

    if (!passwordData.currentPassword) {
      setPasswordMsg({ type: 'error', text: 'Joriy parolni kiritish shart.' });
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setPasswordMsg({ type: 'error', text: 'Yangi parol kamida 8 ta belgidan iborat bo\'lishi kerak.' });
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'Kiritilgan yangi parollar mos kelmadi.' });
      return;
    }

    try {
      setPasswordLoading(true);
      const res = await api.post('/profile/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });

      if (res.success) {
        setPasswordMsg({ type: 'success', text: 'Parolingiz muvaffaqiyatli o\'zgartirildi!' });
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err.message || 'Parolni o\'zgartirishda xatolik yuz berdi.' });
    } finally {
      setPasswordLoading(false);
    }
  };

  const roleBadgeClass = {
    ADMIN: 'badge-admin',
    MANAGER: 'badge-manager',
    EMPLOYEE: 'badge-employee'
  }[profileData.role] || 'badge-employee';

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Top Banner */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        paddingBottom: '1.25rem',
        borderBottom: '1px solid #1E293B'
      }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '0.25rem' }}>
            Foydalanuvchi Profili
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#94A3B8' }}>
            FINORA tizimidagi shaxsiy profilingiz va hisob xavfsizlik sozlamalari
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span className={`badge ${roleBadgeClass}`} style={{ fontSize: '0.85rem', padding: '0.35rem 0.85rem' }}>
            <Shield size={14} />
            {profileData.role}
          </span>
          <span className={`badge ${profileData.status === 'active' ? 'badge-active' : 'badge-blocked'}`}>
            {profileData.status === 'active' ? 'Faol' : 'Bloklangan'}
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
        {/* Section 1: Edit Profile */}
        <div className="finora-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '1.25rem' }}>
            <User size={18} style={{ color: '#3B82F6' }} />
            <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#F1F5F9' }}>
              Shaxsiy ma'lumotlar
            </h2>
          </div>

          {profileMsg.text && (
            <div className={`alert ${profileMsg.type === 'error' ? 'alert-error' : 'alert-success'}`}>
              {profileMsg.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
              <div>{profileMsg.text}</div>
            </div>
          )}

          <form onSubmit={handleProfileSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="first_name">Ism</label>
              <input
                id="first_name"
                type="text"
                className="form-input"
                value={profileData.first_name}
                onChange={(e) => setProfileData({ ...profileData, first_name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="last_name">Familiya</label>
              <input
                id="last_name"
                type="text"
                className="form-input"
                value={profileData.last_name}
                onChange={(e) => setProfileData({ ...profileData, last_name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="email">Email manzil (O'zgartirib bo'lmaydi)</label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                <input
                  id="email"
                  type="email"
                  className="form-input"
                  style={{ paddingLeft: '36px', opacity: 0.7, cursor: 'not-allowed' }}
                  value={profileData.email}
                  disabled
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem', marginBottom: '1.25rem', color: '#94A3B8', fontSize: '0.75rem' }}>
              <Clock size={14} />
              <span>Ro'yxatdan o'tgan sana: {profileData.created_at ? new Date(profileData.created_at).toLocaleString('uz-UZ') : 'Noma\'lum'}</span>
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={profileLoading}
              style={{ width: '100%' }}
            >
              <Save size={16} />
              {profileLoading ? 'Saqlanmoqda...' : 'O\'zgarishlarni saqlash'}
            </button>
          </form>
        </div>

        {/* Section 2: Change Password */}
        <div className="finora-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '1.25rem' }}>
            <KeyRound size={18} style={{ color: '#3B82F6' }} />
            <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#F1F5F9' }}>
              Parolni o'zgartirish
            </h2>
          </div>

          {passwordMsg.text && (
            <div className={`alert ${passwordMsg.type === 'error' ? 'alert-error' : 'alert-success'}`}>
              {passwordMsg.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
              <div>{passwordMsg.text}</div>
            </div>
          )}

          <form onSubmit={handlePasswordSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="currentPassword">Joriy parol</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                <input
                  id="currentPassword"
                  type="password"
                  className="form-input"
                  style={{ paddingLeft: '36px' }}
                  placeholder="Hozirgi parolingiz"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="newPassword">Yangi parol (kamida 8 belgi)</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                <input
                  id="newPassword"
                  type="password"
                  className="form-input"
                  style={{ paddingLeft: '36px' }}
                  placeholder="Kamida 8 belgi, harf va raqam"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirmPassword">Yangi parolni tasdiqlash</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                <input
                  id="confirmPassword"
                  type="password"
                  className="form-input"
                  style={{ paddingLeft: '36px' }}
                  placeholder="Yangi parolni qayta kiriting"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={passwordLoading}
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              <KeyRound size={16} />
              {passwordLoading ? 'Yangilanmoqda...' : 'Yangi parolni o\'rnatish'}
            </button>
          </form>
        </div>
      </div>

      {/* Section 3: Active Permissions for this Role */}
      <div className="finora-card">
        <h2 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#F1F5F9', marginBottom: '0.75rem' }}>
          Sizning rolingizga berilgan ruxsatlar ({profileData.role})
        </h2>
        <p style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: '1rem' }}>
          Ushbu ruxsatlar administrator tomonidan Access Control tizimida boshqariladi:
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '0.75rem' }}>
          {userPermissions.map((perm) => (
            <div
              key={perm.permission_key}
              style={{
                padding: '0.75rem',
                backgroundColor: '#0B0F19',
                borderRadius: '6px',
                border: '1px solid #1E293B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <p style={{ fontSize: '0.82rem', fontWeight: 500, color: '#F1F5F9' }}>{perm.description}</p>
                <code style={{ fontSize: '0.7rem', color: '#64748B' }}>{perm.permission_key}</code>
              </div>
              <span className={`badge ${perm.enabled ? 'badge-active' : 'badge-blocked'}`} style={{ fontSize: '0.7rem' }}>
                {perm.enabled ? 'Ruxsat' : 'Taqiqlangan'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
