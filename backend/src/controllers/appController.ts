import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../prismaClient';
import { AuthRequest } from '../middlewares/auth';
import { EntryType, Role } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secreto_123';

// Validaciones con Zod
const registerAdminSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(4, "Mínimo 4 caracteres"),
  companyName: z.string().min(2, "Nombre de empresa demasiado corto")
});

const registerEmployeeSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(4, "Mínimo 4 caracteres"),
  companyCode: z.string().min(5, "El código de empresa no es válido")
});

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(4, "Contraseña incorrecta")
});

const entrySchema = z.object({
  type: z.enum(['IN', 'OUT']),
  lat: z.preprocess((val) => (val === '' || val == null ? null : Number(val)), z.number().nullable().optional()),
  lng: z.preprocess((val) => (val === '' || val == null ? null : Number(val)), z.number().nullable().optional())
});

// 1. REGISTRO DE ADMINISTRADOR (Crea empresa)
export const registerAdmin = async (req: Request, res: Response) => {
  try {
    const result = registerAdminSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ success: false, message: result.error.errors[0].message });

    const { email, password, companyName } = result.data;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(400).json({ success: false, message: "El email ya está registrado" });

    // Generar un código único de empresa (ej: COMP-12345)
    const companyCode = `${companyName.substring(0, 4).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`;

    const company = await prisma.company.create({
      data: { name: companyName, code: companyCode }
    });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, role: Role.ADMIN, companyId: company.id }
    });

    return res.status(201).json({ 
      success: true, 
      message: "Admin y Empresa creados con éxito.",
      companyCode: company.code 
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Error al registrar administrador" });
  }
};

// 2. REGISTRO DE TRABAJADOR (Se une mediante código)
export const registerEmployee = async (req: Request, res: Response) => {
  try {
    const result = registerEmployeeSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ success: false, message: result.error.errors[0].message });

    const { email, password, companyCode } = result.data;

    const company = await prisma.company.findUnique({ where: { code: companyCode } });
    if (!company) return res.status(400).json({ success: false, message: "El código de empresa no existe" });

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(400).json({ success: false, message: "El email ya está registrado" });

    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.create({
      data: { email, password: hashedPassword, role: Role.EMPLOYEE, companyId: company.id }
    });

    return res.status(201).json({ success: true, message: "Te has registrado correctamente como trabajador" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Error al registrar empleado" });
  }
};

// 3. LOGIN COMÚN
export const login = async (req: Request, res: Response) => {
  try {
    const result = loginSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ success: false, message: result.error.errors[0].message });

    const { email, password } = result.data;
    const user = await prisma.user.findUnique({ 
      where: { email },
      include: { company: true } 
    });

    if (!user) return res.status(400).json({ success: false, message: 'Usuario no encontrado' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ success: false, message: 'Contraseña incorrecta' });

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });

    res.cookie('token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 8 * 60 * 60 * 1000
    });

    res.json({ 
      success: true, 
      user: { 
        id: user.id, 
        email: user.email, 
        role: user.role, 
        companyName: user.company.name,
        companyCode: user.company.code
      } 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error en el inicio de sesión' });
  }
};

// 4. CREAR FICHAJE (Se queda prácticamente igual)
export const createEntry = async (req: AuthRequest, res: Response) => {
  try {
    const result = entrySchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ success: false, message: 'Datos incorrectos' });

    const { type, lat, lng } = result.data;
    if (!req.userId) return res.status(401).json({ success: false, message: 'No autenticado' });

    const prismaType = type === 'IN' ? EntryType.IN : EntryType.OUT;
    let durationMinutes: number | null = null;

    if (prismaType === EntryType.OUT) {
      const lastIn = await prisma.timeEntry.findFirst({
        where: { userId: req.userId, type: EntryType.IN },
        orderBy: { createdAt: 'desc' }
      });
      if (lastIn) {
        const diffMs = new Date().getTime() - new Date(lastIn.createdAt).getTime();
        durationMinutes = Math.floor(diffMs / 1000 / 60);
      }
    }

    const entry = await prisma.timeEntry.create({
      data: {
        type: prismaType,
        lat: lat || null,
        lng: lng || null,
        device: req.headers['user-agent'] || 'Desconocido',
        userId: req.userId,
        duration: durationMinutes
      }
    });

    res.status(201).json({ success: true, message: type === 'IN' ? 'Entrada registrada' : 'Salida registrada', entry });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al fichar' });
  }
};

// 5. MIS FICHAJES
export const getMyEntries = async (req: AuthRequest, res: Response) => {
  try {
    const entries = await prisma.timeEntry.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' }
    });
    res.json(entries);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al obtener historial' });
  }
};

// 6. PANEL ADMIN GLOBAL: FILTRADO POR SU PROPIA EMPRESA
export const getAllEntries = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) return res.status(401).json({ success: false, message: 'No autenticado' });

    // Buscamos a qué empresa pertenece el administrador logueado
    const adminUser = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!adminUser) return res.status(404).json({ success: false, message: 'Admin no encontrado' });

    // Obtenemos solo los fichajes de usuarios que compartan la misma empresa del admin
    const entries = await prisma.timeEntry.findMany({
      where: {
        user: { companyId: adminUser.companyId }
      },
      include: { user: { select: { email: true } } },
      orderBy: { createdAt: 'desc' }
    });

    res.json(entries);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error en el panel de administración' });
  }
};

export const logout = (_req: Request, res: Response) => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Sesión cerrada' });
};