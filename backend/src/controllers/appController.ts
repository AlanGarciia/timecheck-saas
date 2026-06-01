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
    if (!result.success) {
      const issues = (result as any).error.issues;
      return res.status(400).json({ success: false, message: issues[0]?.message || "Datos inválidos" });
    }

    const { email, password, companyName } = result.data;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(400).json({ success: false, message: "El email ya está registrado" });

    // Generar un código único de empresa (ej: COMP-12345)
    const companyCode = `${companyName.substring(0, 4).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`;

    const company = await prisma.company.create({
      data: { name: companyName, code: companyCode }
    });

    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.create({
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
    if (!result.success) {
      const issues = (result as any).error.issues;
      return res.status(400).json({ success: false, message: issues[0]?.message || "Datos inválidos" });
    }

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
    if (!result.success) {
      const issues = (result as any).error.issues;
      return res.status(400).json({ success: false, message: issues[0]?.message || "Datos inválidos" });
    }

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

// 4. CREAR FICHAJE
export const createEntry = async (req: AuthRequest, res: Response) => {
  try {
    const result = entrySchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ success: false, message: 'Datos incorrectos' });

    const { type, lat, lng } = result.data;
    if (!req.userId) return res.status(401).json({ success: false, message: 'No autenticado' });

    const prismaType = type === 'IN' ? EntryType.IN : EntryType.OUT;

    // Validar coherencia: no permitir IN si ya está dentro, ni OUT si ya está fuera
    const lastEntry = await prisma.timeEntry.findFirst({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' }
    });

    if (prismaType === EntryType.IN && lastEntry?.type === EntryType.IN) {
      return res.status(400).json({ success: false, message: 'Ya tienes una entrada activa. Ficha la salida primero.' });
    }
    if (prismaType === EntryType.OUT && (!lastEntry || lastEntry.type === EntryType.OUT)) {
      return res.status(400).json({ success: false, message: 'No tienes ninguna entrada activa para cerrar.' });
    }

    let durationMinutes: number | null = null;
    if (prismaType === EntryType.OUT && lastEntry) {
      const diffMs = new Date().getTime() - new Date(lastEntry.createdAt).getTime();
      durationMinutes = Math.floor(diffMs / 1000 / 60);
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

    const adminUser = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!adminUser) return res.status(404).json({ success: false, message: 'Admin no encontrado' });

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

// 7. CERRAR SESIÓN
export const logout = (_req: Request, res: Response) => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Sesión cerrada' });
};

// 8. VERIFICAR SESIÓN ACTUAL (para revalidar al recargar la página)
export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) return res.status(401).json({ success: false, message: 'No autenticado' });

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { company: true }
    });

    if (!user) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });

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
    res.status(500).json({ success: false, message: 'Error al verificar sesión' });
  }
};

// 9. ESTADO DE JORNADA EN VIVO (fichado ahora, minutos de hoy y de la semana)
export const getStatus = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) return res.status(401).json({ success: false, message: 'No autenticado' });

    const now = new Date();

    // Inicio del día (00:00 hora del servidor)
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);

    // Inicio de la semana (lunes 00:00)
    const startOfWeek = new Date(startOfDay);
    const day = startOfWeek.getDay(); // 0=domingo, 1=lunes...
    const diffToMonday = (day === 0 ? -6 : 1) - day;
    startOfWeek.setDate(startOfWeek.getDate() + diffToMonday);

    // Traemos los fichajes de la semana en orden ascendente
    const entries = await prisma.timeEntry.findMany({
      where: { userId: req.userId, createdAt: { gte: startOfWeek } },
      orderBy: { createdAt: 'asc' }
    });

    // Suma minutos trabajados emparejando IN->OUT; la sesión abierta cuenta hasta "since"
    const sumMinutes = (list: typeof entries, since: Date) => {
      let total = 0;
      let openIn: Date | null = null;
      for (const e of list) {
        if (e.type === EntryType.IN) {
          openIn = new Date(e.createdAt);
        } else if (e.type === EntryType.OUT && openIn) {
          total += Math.floor((new Date(e.createdAt).getTime() - openIn.getTime()) / 60000);
          openIn = null;
        }
      }
      if (openIn) total += Math.floor((since.getTime() - openIn.getTime()) / 60000);
      return total;
    };

    const weekEntries = entries;
    const todayEntries = entries.filter((e) => new Date(e.createdAt) >= startOfDay);

    const weekMinutes = sumMinutes(weekEntries, now);
    const todayMinutes = sumMinutes(todayEntries, now);

    // ¿Está fichado ahora? El último fichaje (global) debe ser un IN
    const lastEntry = await prisma.timeEntry.findFirst({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' }
    });

    const isClockedIn = lastEntry?.type === EntryType.IN;
    const clockedInSince = isClockedIn ? lastEntry!.createdAt : null;

    res.json({
      success: true,
      isClockedIn,
      clockedInSince,
      todayMinutes,
      weekMinutes,
      serverTime: now // para que el front sincronice el cronómetro
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al obtener el estado' });
  }
};