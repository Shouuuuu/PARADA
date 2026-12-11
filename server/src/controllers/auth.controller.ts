import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import prisma from '../config/db';

const JWT_SECRET = process.env.JWT_SECRET || 'parada_dev_secret_change_in_prod';

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { studentNumber, fullName, email, password, role } = req.body;

    if (!fullName || !email || !password) {
      res.status(400).json({ message: 'Full name, email, and password are required.' });
      return;
    }

    const assignedRole: Role =
      role && Object.values(Role).includes(role) ? role : Role.STUDENT;

    if (assignedRole === Role.STUDENT && !studentNumber) {
      res.status(400).json({ message: 'Student number is required for student accounts.' });
      return;
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email.toLowerCase().trim() },
          ...(studentNumber ? [{ studentNumber: studentNumber.trim() }] : []),
        ],
      },
    });

    if (existingUser) {
      res.status(409).json({ message: 'Email or student number is already registered.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        studentNumber: assignedRole === Role.STUDENT ? studentNumber.trim() : null,
        fullName: fullName.trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        role: assignedRole,
      },
      select: {
        id: true,
        studentNumber: true,
        fullName: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({ user, token });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error during registration.' });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required.' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      user: {
        id: user.id,
        studentNumber: user.studentNumber,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
      token,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login.' });
  }
};

export const getMe = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        studentNumber: true,
        fullName: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    res.json({ user });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({ message: 'Server error fetching profile.' });
  }
};