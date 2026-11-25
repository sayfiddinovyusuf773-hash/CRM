import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDatabase, createDatabaseBackup } from './config/database.js';

import authRoutes from './routes/authRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import roleRoutes from './routes/roleRoutes.js';
import accessControlRoutes from './routes/accessControlRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize FINORA Database
initDatabase();

const app = express();
const PORT = process.env.PORT || 5000;

// Security Middleware & CORS
app.use(cors({
  origin: true, // Allow frontend origin
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Custom Security Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/users', roleRoutes);
app.use('/api/access-control', accessControlRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    system: 'FINORA ENTERPRISE ACCESS MANAGEMENT',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// System backup trigger endpoint (Admin or automated maintenance)
app.post('/api/system/backup', (req, res) => {
  const backupFile = createDatabaseBackup();
  res.json({
    success: true,
    message: 'FINORA ma\'lumotlar bazasi nusxasi muvaffaqiyatli saqlandi.',
    backupFile
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'So\'ralgan API endpoint FINORA tizimida topilmadi.'
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('FINORA Server Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Serverda ichki xatolik yuz berdi.'
  });
});

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`FINORA ENTERPRISE AUTH & ACCESS MANAGEMENT SERVER`);
  console.log(`Port: ${PORT} | Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
  console.log(`=======================================================`);
});

export default app;
