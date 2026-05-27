import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { login, createEntry, getMyEntries, getAllEntries, logout, registerAdmin, registerEmployee } from './controllers/appController';
import { verifyToken, isAdmin } from './middlewares/auth';

dotenv.config();
const app = express();

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Nuevas rutas de registro multi-tenant
app.post('/api/auth/register-admin', registerAdmin);
app.post('/api/auth/register-employee', registerEmployee);

// Rutas existentes
app.post('/api/auth/login', login);
app.post('/api/auth/logout', logout);
app.post('/api/entries', verifyToken, createEntry);
app.get('/api/entries/me', verifyToken, getMyEntries);
app.get('/api/entries/admin', verifyToken, isAdmin, getAllEntries);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor SaaS corriendo en http://localhost:${PORT}`);
});