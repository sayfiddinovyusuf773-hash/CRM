import { initDatabase, db, createDatabaseBackup } from '../../backend/config/database.js';

console.log('Running FINORA Database initialization...');
initDatabase();
console.log('FINORA Database schema initialized successfully.');

const users = db.prepare('SELECT id, first_name, last_name, email, role, status FROM users').all();
console.log('Current FINORA Users count:', users.length);
console.log(users);

const permissions = db.prepare('SELECT role, COUNT(*) as count FROM permissions GROUP BY role').all();
console.log('Permissions breakdown:', permissions);

const backupFile = createDatabaseBackup();
console.log('Created initial backup:', backupFile);
