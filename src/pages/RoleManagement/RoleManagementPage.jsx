import React, { useState, useEffect } from 'react';
import { Users, UserPlus, CheckCircle2, AlertCircle, Trash2, Ban, Check, Search, Filter, X } from 'lucide-react';
import { api } from '../../services/api.js';

export default function RoleManagementPage({ user }) {
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [message, setMessage] = useState({ type: '', text: '' });
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);

  // New User Form State
  const [newUser, setNewUser] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    role: user.role === 'MANAGER' ? 'EMPLOYEE' : 'EMPLOYEE',
    status: 'active'
  });

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/users');
      if (res.success && res.data) {
        setUsersList(res.data.users);
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Foydalanuvchilarni yuklashda xatolik yuz berdi.' });
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (targetUserId, newRole) => {
    setMessage({ type: '', text: '' });
    try {
      const res = await api.patch(`/users/${targetUserId}/role`, { role: newRole });
      if (res.success) {
        setMessage({ type: 'success', text: res.message });
        loadUsers();
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Rolni o\'zgartirishda xatolik yuz berdi.' });
    }
  };

  const handleStatusToggle = async (targetUserId) => {
    setMessage({ type: '', text: '' });
    try {
      const res = await api.patch(`/users/${targetUserId}/status`, {});
      if (res.success) {
        setMessage({ type: 'success', text: res.message });
        loadUsers();
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Statusni o\'zgartirishda xatolik yuz berdi.' });
    }
  };

  const handleDeleteUser = async (targetUserId, targetEmail) => {
    if (!window.confirm(`Haqiqatan ham ${targetEmail} hisobini FINORA tizimidan butunlay o'chirmoqchimisiz?`)) {
      return;
    }

    setMessage({ type: '', text: '' });
    try {
      const res = await api.delete(`/users/${targetUserId}`);
      if (res.success) {
        setMessage({ type: 'success', text: res.message });
        loadUsers();
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Foydalanuvchini o\'chirishda xatolik yuz berdi.' });
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setModalLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await api.post('/users', newUser);
      if (res.success) {
        setMessage({ type: 'success', text: 'Yangi foydalanuvchi muvaffaqiyatli yaratildi!' });
        setIsAddModalOpen(false);
        setNewUser({
          first_name: '',
          last_name: '',
          email: '',
          password: '',
          role: 'EMPLOYEE',
          status: 'active'
        });
        loadUsers();
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Foydalanuvchi yaratishda xatolik yuz berdi.' });
    } finally {
      setModalLoading(false);
    }
  };

  // Filtered list
  const filteredUsers = usersList.filter((u) => {
    const matchSearch = (u.first_name + ' ' + u.last_name + ' ' + u.email)
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
    const matchStatus = statusFilter === 'ALL' || u.status === statusFilter;

    return matchSearch && matchRole && matchStatus;
  });

  const roleBadgeClass = {
    ADMIN: 'badge-admin',
    MANAGER: 'badge-manager',
    EMPLOYEE: 'badge-employee'
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Page Header */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <Users size={22} style={{ color: '#3B82F6' }} />
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#F1F5F9' }}>
              Role Management
            </h1>
          </div>
          <p style={{ fontSize: '0.875rem', color: '#94A3B8', marginTop: '0.25rem' }}>
            Foydalanuvchilar hisoblarini yaratish, rollarni belgilash va faollik holatini boshqarish
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="btn-primary"
        >
          <UserPlus size={16} />
          Foydalanuvchi qo'shish
        </button>
      </div>

      {/* Notification Banner */}
      {message.text && (
        <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {message.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <div>{message.text}</div>
        </div>
      )}

      {/* Filters & Search Toolbar */}
      <div className="finora-card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '36px' }}
              placeholder="Ism, familiya yoki email orqali qidirish..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Role Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={15} style={{ color: '#64748B' }} />
            <select
              className="form-input"
              style={{ width: 'auto', padding: '0.5rem 0.75rem', cursor: 'pointer' }}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="ALL">Barcha rollar</option>
              {user.role === 'ADMIN' && <option value="ADMIN">ADMIN</option>}
              <option value="MANAGER">MANAGER</option>
              <option value="EMPLOYEE">EMPLOYEE</option>
            </select>
          </div>

          {/* Status Filter */}
          <select
            className="form-input"
            style={{ width: 'auto', padding: '0.5rem 0.75rem', cursor: 'pointer' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Barcha holatlar</option>
            <option value="active">Faol</option>
            <option value="blocked">Bloklangan</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="finora-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#0B0F19', borderBottom: '1px solid #1E293B', color: '#94A3B8' }}>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600 }}>ID</th>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600 }}>Foydalanuvchi</th>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600 }}>Email</th>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600 }}>Rol</th>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600 }}>Holat</th>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, textAlign: 'right' }}>Amallar</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                    Yuklanmoqda...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
                    Qidiruv bo'yicha hech qanday foydalanuvchi topilmadi.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isSelf = u.id === user.id;
                  const canEditRole = user.role === 'ADMIN';
                  const canToggle = user.role === 'ADMIN' || (user.role === 'MANAGER' && u.role === 'EMPLOYEE');
                  const canDelete = user.role === 'ADMIN' && !isSelf;

                  return (
                    <tr
                      key={u.id}
                      style={{
                        borderBottom: '1px solid #1E293B',
                        transition: 'background-color 0.15s ease'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1C2638')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <td style={{ padding: '1rem 1.25rem', color: '#64748B', fontFamily: 'JetBrains Mono, monospace' }}>
                        #{u.id}
                      </td>
                      <td style={{ padding: '1rem 1.25rem', fontWeight: 500, color: '#F1F5F9' }}>
                        {u.first_name} {u.last_name}
                        {isSelf && (
                          <span style={{ marginLeft: '0.5rem', fontSize: '0.7rem', color: '#3B82F6' }}>
                            (Siz)
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '1rem 1.25rem', color: '#94A3B8' }}>
                        {u.email}
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        {canEditRole ? (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            className="form-input"
                            style={{
                              padding: '0.3rem 0.5rem',
                              width: 'auto',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              backgroundColor: '#0B0F19',
                              borderColor: '#1E293B',
                              cursor: 'pointer'
                            }}
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="MANAGER">MANAGER</option>
                            <option value="EMPLOYEE">EMPLOYEE</option>
                          </select>
                        ) : (
                          <span className={`badge ${roleBadgeClass[u.role] || 'badge-employee'}`}>
                            {u.role}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span className={`badge ${u.status === 'active' ? 'badge-active' : 'badge-blocked'}`}>
                          {u.status === 'active' ? 'Faol' : 'Bloklangan'}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                          {canToggle && !isSelf && (
                            <button
                              type="button"
                              onClick={() => handleStatusToggle(u.id)}
                              className="btn-ghost"
                              style={{
                                padding: '0.35rem 0.6rem',
                                fontSize: '0.75rem',
                                color: u.status === 'active' ? '#F87171' : '#34D399',
                                border: '1px solid #1E293B'
                              }}
                              title={u.status === 'active' ? 'Hisobni bloklash' : 'Hisobni faollashtirish'}
                            >
                              {u.status === 'active' ? (
                                <>
                                  <Ban size={13} style={{ display: 'inline', marginRight: '4px' }} />
                                  Bloklash
                                </>
                              ) : (
                                <>
                                  <Check size={13} style={{ display: 'inline', marginRight: '4px' }} />
                                  Faollashtirish
                                </>
                              )}
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.id, u.email)}
                              className="btn-ghost"
                              style={{
                                padding: '0.35rem 0.6rem',
                                fontSize: '0.75rem',
                                color: '#EF4444',
                                border: '1px solid rgba(239, 68, 68, 0.2)'
                              }}
                              title="Tizimdan butunlay o'chirish"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      {isAddModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          zIndex: 50
        }}>
          <div className="finora-card animate-fade-in" style={{
            maxWidth: '500px',
            width: '100%',
            backgroundColor: '#161E2E',
            border: '1px solid #1E293B',
            boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <UserPlus size={18} style={{ color: '#3B82F6' }} />
                <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#F1F5F9' }}>
                  Yangi foydalanuvchi qo'shish
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="btn-ghost"
                style={{ padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateUser}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="first_name">Ism</label>
                  <input
                    id="first_name"
                    type="text"
                    className="form-input"
                    value={newUser.first_name}
                    onChange={(e) => setNewUser({ ...newUser, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="last_name">Familiya</label>
                  <input
                    id="last_name"
                    type="text"
                    className="form-input"
                    value={newUser.last_name}
                    onChange={(e) => setNewUser({ ...newUser, last_name: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  className="form-input"
                  placeholder="nomi@finora.io"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="password">Boshlang'ich parol (kamida 8 belgi)</label>
                <input
                  id="password"
                  type="password"
                  className="form-input"
                  placeholder="Kamida 8 belgi, harf va raqam"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="role">Rol</label>
                  <select
                    id="role"
                    className="form-input"
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  >
                    {user.role === 'ADMIN' && <option value="ADMIN">ADMIN</option>}
                    {user.role === 'ADMIN' && <option value="MANAGER">MANAGER</option>}
                    <option value="EMPLOYEE">EMPLOYEE</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="status">Boshlang'ich holat</label>
                  <select
                    id="status"
                    className="form-input"
                    value={newUser.status}
                    onChange={(e) => setNewUser({ ...newUser, status: e.target.value })}
                  >
                    <option value="active">Faol</option>
                    <option value="blocked">Bloklangan</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="btn-secondary"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={modalLoading}
                >
                  {modalLoading ? 'Qo\'shilmoqda...' : 'Foydalanuvchini yaratish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
