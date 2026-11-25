import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Root CRM/CRM directory
const rootDir = path.resolve(__dirname, '../../');
const dbDir = path.join(rootDir, 'database');
const backupDir = path.join(dbDir, 'backups');
const dbPath = path.join(dbDir, 'finora.sqlite');

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

export function createDatabaseBackup() {
  if (fs.existsSync(dbPath)) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(backupDir, `finora_backup_${timestamp}.sqlite`);
    fs.copyFileSync(dbPath, backupFile);
    return backupFile;
  }
  return null;
}

export const db = new DatabaseSync(dbPath);

// Enable WAL mode & foreign keys for enterprise integrity
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  // 1. Users Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('ADMIN', 'MANAGER', 'EMPLOYEE')) DEFAULT 'EMPLOYEE',
      status TEXT NOT NULL CHECK(status IN ('active', 'blocked')) DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // 2. Refresh Tokens Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      revoked_at TEXT
    );
  `);

  // 3. Password Reset Tokens Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      used_at TEXT
    );
  `);

  // 4. Audit Logs Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      status TEXT NOT NULL,
      details TEXT,
      created_at TEXT NOT NULL
    );
  `);

  // 5. Role Permissions Matrix Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL CHECK(role IN ('ADMIN', 'MANAGER', 'EMPLOYEE')),
      permission_key TEXT NOT NULL,
      resource TEXT NOT NULL,
      action TEXT NOT NULL,
      description TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      UNIQUE(role, permission_key)
    );
  `);

  // Seed default permissions if empty
  const countPerms = db.prepare('SELECT COUNT(*) as count FROM permissions').get();
  if (countPerms.count === 0) {
    const defaultPermissions = [
      // ADMIN permissions
      { role: 'ADMIN', permission_key: 'users:view_all', resource: 'users', action: 'view_all', description: 'Barcha foydalanuvchilar ro\'yxatini ko\'rish' },
      { role: 'ADMIN', permission_key: 'users:create', resource: 'users', action: 'create', description: 'Yangi foydalanuvchi yaratish' },
      { role: 'ADMIN', permission_key: 'users:edit_role', resource: 'users', action: 'edit_role', description: 'Foydalanuvchi rolini o\'zgartirish' },
      { role: 'ADMIN', permission_key: 'users:toggle_status', resource: 'users', action: 'toggle_status', description: 'Foydalanuvchini bloklash / faollashtirish' },
      { role: 'ADMIN', permission_key: 'users:delete', resource: 'users', action: 'delete', description: 'Foydalanuvchini tizimdan o\'chirish' },
      { role: 'ADMIN', permission_key: 'access_control:manage', resource: 'access_control', action: 'manage', description: 'Ruxsatlar matritsasini tahrirlash' },
      { role: 'ADMIN', permission_key: 'audit:view', resource: 'audit', action: 'view', description: 'Xavfsizlik audit loglarini ko\'rish' },
      { role: 'ADMIN', permission_key: 'profile:manage_own', resource: 'profile', action: 'manage_own', description: 'O\'z profilini ko\'rish va tahrirlash' },

      // MANAGER permissions
      { role: 'MANAGER', permission_key: 'users:view_all', resource: 'users', action: 'view_all', description: 'Foydalanuvchilar ro\'yxatini ko\'rish (xodimlar)' },
      { role: 'MANAGER', permission_key: 'users:create', resource: 'users', action: 'create', description: 'Yangi xodim qo\'shish' },
      { role: 'MANAGER', permission_key: 'users:edit_role', resource: 'users', action: 'edit_role', description: 'Xodim rolini o\'zgartirish (faqat xodimlar)', enabled: 0 },
      { role: 'MANAGER', permission_key: 'users:toggle_status', resource: 'users', action: 'toggle_status', description: 'Xodimni faollashtirish / bloklash' },
      { role: 'MANAGER', permission_key: 'users:delete', resource: 'users', action: 'delete', description: 'Foydalanuvchini o\'chirish', enabled: 0 },
      { role: 'MANAGER', permission_key: 'access_control:manage', resource: 'access_control', action: 'manage', description: 'Ruxsatlar matritsasini ko\'rish', enabled: 0 },
      { role: 'MANAGER', permission_key: 'audit:view', resource: 'audit', action: 'view', description: 'Xavfsizlik audit loglarini ko\'rish', enabled: 1 },
      { role: 'MANAGER', permission_key: 'profile:manage_own', resource: 'profile', action: 'manage_own', description: 'O\'z profilini ko\'rish va tahrirlash' },

      // EMPLOYEE permissions
      { role: 'EMPLOYEE', permission_key: 'users:view_all', resource: 'users', action: 'view_all', description: 'Boshqa foydalanuvchilarni ko\'rish', enabled: 0 },
      { role: 'EMPLOYEE', permission_key: 'users:create', resource: 'users', action: 'create', description: 'Foydalanuvchi yaratish', enabled: 0 },
      { role: 'EMPLOYEE', permission_key: 'users:edit_role', resource: 'users', action: 'edit_role', description: 'Rolni o\'zgartirish', enabled: 0 },
      { role: 'EMPLOYEE', permission_key: 'users:toggle_status', resource: 'users', action: 'toggle_status', description: 'Statusni o\'zgartirish', enabled: 0 },
      { role: 'EMPLOYEE', permission_key: 'users:delete', resource: 'users', action: 'delete', description: 'Foydalanuvchini o\'chirish', enabled: 0 },
      { role: 'EMPLOYEE', permission_key: 'access_control:manage', resource: 'access_control', action: 'manage', description: 'Ruxsatlar matritsasi', enabled: 0 },
      { role: 'EMPLOYEE', permission_key: 'audit:view', resource: 'audit', action: 'view', description: 'Audit loglar', enabled: 0 },
      { role: 'EMPLOYEE', permission_key: 'profile:manage_own', resource: 'profile', action: 'manage_own', description: 'O\'z profilini ko\'rish va tahrirlash', enabled: 1 },
    ];

    const insertStmt = db.prepare(`
      INSERT INTO permissions (role, permission_key, resource, action, description, enabled)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const p of defaultPermissions) {
      insertStmt.run(p.role, p.permission_key, p.resource, p.action, p.description, p.enabled ?? 1);
    }
  }

  // Seed default admin and initial users if users table is empty
  const countUsers = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (countUsers.count === 0) {
    const now = new Date().toISOString();
    const adminPasswordHash = bcrypt.hashSync('FinoraAdmin2026!', 10);
    const managerPasswordHash = bcrypt.hashSync('FinoraManager2026!', 10);
    const employeePasswordHash = bcrypt.hashSync('FinoraEmployee2026!', 10);

    const insertUser = db.prepare(`
      INSERT INTO users (first_name, last_name, email, password_hash, role, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertUser.run('Finora', 'Administrator', 'admin@finora.io', adminPasswordHash, 'ADMIN', 'active', now, now);
    insertUser.run('Ali', 'Manager', 'manager@finora.io', managerPasswordHash, 'MANAGER', 'active', now, now);
    insertUser.run('Shohruh', 'Employee', 'employee@finora.io', employeePasswordHash, 'EMPLOYEE', 'active', now, now);

    // Initial audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, ip_address, user_agent, status, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(1, 'SYSTEM_INITIALIZATION', '127.0.0.1', 'Finora Migration Engine', 'SUCCESS', 'Boshlang\'ich FINORA ma\'lumotlar bazasi va rollar yaratildi', now);
  }
}
