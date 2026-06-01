import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import {
  login,
  createEntry,
  getMyEntries,
  getAllEntries,
  logout,
  registerAdmin,
  registerEmployee,
  getMe,
  getStatus,
} from './controllers/appController';
import { verifyToken, isAdmin } from './middlewares/auth';

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

// Rutas de registro multi-tenant
app.post('/api/auth/register-admin', registerAdmin);
app.post('/api/auth/register-employee', registerEmployee);

// Autenticación
app.post('/api/auth/login', login);
app.post('/api/auth/logout', logout);
app.get('/api/auth/me', verifyToken, getMe);

// Fichajes
app.post('/api/entries', verifyToken, createEntry);
app.get('/api/entries/me', verifyToken, getMyEntries);
app.get('/api/entries/status', verifyToken, getStatus);
app.get('/api/entries/admin', verifyToken, isAdmin, getAllEntries);


const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor SaaS corriendo en http://localhost:${PORT}`);
});