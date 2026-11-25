import React, { useState, useEffect } from 'react';
import { Lock, ShieldCheck, Activity, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { api } from '../../services/api.js';

export default function AccessControlPage({ user }) {
  const [activeTab, setActiveTab] = useState('matrix'); // 'matrix' or 'audit'
  const [matrixData, setMatrixData] = useState({ permissions: [], groupedByResource: {}, roles: [] });
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const isAdmin = user.role === 'ADMIN';

  useEffect(() => {
    if (activeTab === 'matrix') {
      loadMatrix();
    } else {
      loadAuditLogs();
    }
  }, [activeTab]);

  const loadMatrix = async () => {
    try {
      setLoading(true);
      const res = await api.get('/access-control/matrix');
      if (res.success && res.data) {
        setMatrixData(res.data);
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Matritsani yuklashda xatolik yuz berdi.' });
    } finally {
      setLoading(false);
    }
  };

  const loadAuditLogs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/access-control/audit-logs');
      if (res.success && res.data) {
        setAuditLogs(res.data.logs || []);
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Audit loglarni yuklashda xatolik yuz berdi.' });
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePermission = async (permissionId, currentEnabled) => {
    if (!isAdmin) {
      setMessage({ type: 'error', text: 'Faqat ADMIN ruxsatlar konfiguratsiyasini o\'zgartira oladi.' });
      return;
    }

    setMessage({ type: '', text: '' });
    try {
      const res = await api.patch(`/access-control/permissions/${permissionId}`, {
        enabled: !currentEnabled
      });

      if (res.success) {
        setMessage({ type: 'success', text: res.message });
        loadMatrix();
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Ruxsatni o\'zgartirishda xatolik yuz berdi.' });
    }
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
            <Lock size={22} style={{ color: '#3B82F6' }} />
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#F1F5F9' }}>
              Access Control & Security
            </h1>
          </div>
          <p style={{ fontSize: '0.875rem', color: '#94A3B8', marginTop: '0.25rem' }}>
            Role-Based Access Control (RBAC) ruxsatlar matritsasi va xavfsizlik auditi
          </p>
        </div>

        {/* Tab switchers */}
        <div style={{
          display: 'flex',
          backgroundColor: '#0B0F19',
          padding: '0.25rem',
          borderRadius: '8px',
          border: '1px solid #1E293B'
        }}>
          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 1rem',
              fontSize: '0.8125rem',
              fontWeight: 500,
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: activeTab === 'matrix' ? '#161E2E' : 'transparent',
              color: activeTab === 'matrix' ? '#3B82F6' : '#94A3B8'
            }}
          >
            <ShieldCheck size={16} />
            RBAC Matritsasi
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 1rem',
              fontSize: '0.8125rem',
              fontWeight: 500,
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: activeTab === 'audit' ? '#161E2E' : 'transparent',
              color: activeTab === 'audit' ? '#3B82F6' : '#94A3B8'
            }}
          >
            <Activity size={16} />
            Xavfsizlik Jurnali (Audit)
          </button>
        </div>
      </div>

      {/* Message Banner */}
      {message.text && (
        <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {message.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <div>{message.text}</div>
        </div>
      )}

      {activeTab === 'matrix' ? (
        /* Tab 1: RBAC Matrix */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="finora-card" style={{ padding: '1rem 1.25rem' }}>
            <p style={{ fontSize: '0.85rem', color: '#94A3B8' }}>
              Quyidagi jadvalda har bir rol uchun tayinlangan ruxsatlar ko'rsatilgan.{' '}
              {isAdmin ? (
                <strong style={{ color: '#3B82F6' }}>
                  ADMIN sifatida siz katakchalarni bosish orqali ruxsatlarni real vaqtda faollashtirishingiz yoki cheklashingiz mumkin.
                </strong>
              ) : (
                <span>Menejer sifatida siz ruxsatlar ro'yxatini ko'rish huquqiga egasiz.</span>
              )}
            </p>
          </div>

          <div className="finora-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0B0F19', borderBottom: '1px solid #1E293B', color: '#94A3B8' }}>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600 }}>Ruxsat nomi & Kaliti</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600 }}>Resurs</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, textAlign: 'center' }}>ADMIN</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, textAlign: 'center' }}>MANAGER</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, textAlign: 'center' }}>EMPLOYEE</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                        Matritsa yuklanmoqda...
                      </td>
                    </tr>
                  ) : (
                    // Distinct permission keys
                    Array.from(new Set(matrixData.permissions.map(p => p.permission_key))).map(key => {
                      const sample = matrixData.permissions.find(p => p.permission_key === key);
                      const adminPerm = matrixData.permissions.find(p => p.permission_key === key && p.role === 'ADMIN');
                      const managerPerm = matrixData.permissions.find(p => p.permission_key === key && p.role === 'MANAGER');
                      const employeePerm = matrixData.permissions.find(p => p.permission_key === key && p.role === 'EMPLOYEE');

                      return (
                        <tr
                          key={key}
                          style={{ borderBottom: '1px solid #1E293B' }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1C2638')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                        >
                          <td style={{ padding: '0.875rem 1.25rem' }}>
                            <div style={{ fontWeight: 500, color: '#F1F5F9' }}>{sample?.description}</div>
                            <code style={{ fontSize: '0.72rem', color: '#64748B' }}>{key}</code>
                          </td>
                          <td style={{ padding: '0.875rem 1.25rem', color: '#94A3B8', textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 600 }}>
                            {sample?.resource}
                          </td>

                          {/* ADMIN cell */}
                          <td style={{ padding: '0.875rem 1.25rem', textAlign: 'center' }}>
                            {adminPerm && (
                              <button
                                type="button"
                                disabled={!isAdmin}
                                onClick={() => handleTogglePermission(adminPerm.id, Boolean(adminPerm.enabled))}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: isAdmin ? 'pointer' : 'default'
                                }}
                              >
                                <span className={`badge ${adminPerm.enabled ? 'badge-active' : 'badge-blocked'}`}>
                                  {adminPerm.enabled ? 'Ruxsat' : 'Taqiqlangan'}
                                </span>
                              </button>
                            )}
                          </td>

                          {/* MANAGER cell */}
                          <td style={{ padding: '0.875rem 1.25rem', textAlign: 'center' }}>
                            {managerPerm && (
                              <button
                                type="button"
                                disabled={!isAdmin}
                                onClick={() => handleTogglePermission(managerPerm.id, Boolean(managerPerm.enabled))}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: isAdmin ? 'pointer' : 'default'
                                }}
                              >
                                <span className={`badge ${managerPerm.enabled ? 'badge-active' : 'badge-blocked'}`}>
                                  {managerPerm.enabled ? 'Ruxsat' : 'Taqiqlangan'}
                                </span>
                              </button>
                            )}
                          </td>

                          {/* EMPLOYEE cell */}
                          <td style={{ padding: '0.875rem 1.25rem', textAlign: 'center' }}>
                            {employeePerm && (
                              <button
                                type="button"
                                disabled={!isAdmin}
                                onClick={() => handleTogglePermission(employeePerm.id, Boolean(employeePerm.enabled))}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: isAdmin ? 'pointer' : 'default'
                                }}
                              >
                                <span className={`badge ${employeePerm.enabled ? 'badge-active' : 'badge-blocked'}`}>
                                  {employeePerm.enabled ? 'Ruxsat' : 'Taqiqlangan'}
                                </span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Tab 2: Security Audit Logs */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <p style={{ fontSize: '0.85rem', color: '#94A3B8' }}>
              Xavfsizlik tizimi tomonidan qayd etilgan so'nggi autentifikatsiya va avtorizatsiya voqealari:
            </p>
            <button
              type="button"
              onClick={loadAuditLogs}
              className="btn-secondary"
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
            >
              <RefreshCw size={14} />
              Yangilash
            </button>
          </div>

          <div className="finora-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8125rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0B0F19', borderBottom: '1px solid #1E293B', color: '#94A3B8' }}>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Vaqt</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Voqea (Action)</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Foydalanuvchi</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>IP Manzil</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Holat</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Tafsilotlar</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                        Jurnallar yuklanmoqda...
                      </td>
                    </tr>
                  ) : auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>
                        Hech qanday audit qaydlari topilmadi.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr
                        key={log.id}
                        style={{ borderBottom: '1px solid #1E293B' }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1C2638')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        <td style={{ padding: '0.75rem 1rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                          {new Date(log.created_at).toLocaleString('uz-UZ')}
                        </td>
                        <td style={{ padding: '0.75rem 1rem', fontWeight: 600, color: '#F1F5F9' }}>
                          <code>{log.action}</code>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', color: '#94A3B8' }}>
                          {log.user_email || 'Anonim / Mehmon'}
                        </td>
                        <td style={{ padding: '0.75rem 1rem', color: '#64748B', fontFamily: 'JetBrains Mono, monospace' }}>
                          {log.ip_address}
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <span className={`badge ${
                            log.status === 'SUCCESS' ? 'badge-active' :
                            log.status === 'BLOCKED' ? 'badge-blocked' :
                            log.status === 'FAILED' ? 'badge-blocked' : 'badge-manager'
                          }`}>
                            {log.status}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', color: '#94A3B8' }}>
                          {log.details}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
