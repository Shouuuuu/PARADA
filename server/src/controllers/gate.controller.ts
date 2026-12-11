import { Request, Response } from 'express';
import { ParkingStatus, Role } from '@prisma/client';
import prisma from '../config/db';

export const scanVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }

    const { qrToken, plateNumber } = req.body;

    if (!qrToken && !plateNumber) {
      res.status(400).json({ message: 'Provide either a qrToken or a plate/MV number.' });
      return;
    }

    const normalizedQuery = (qrToken || plateNumber).trim();

    const vehicle = await prisma.vehicle.findFirst({
      where: qrToken
        ? { qrToken: normalizedQuery }
        : {
            OR: [
              { plateNumber: { equals: normalizedQuery, mode: 'insensitive' } },
              { mvFileNumber: { equals: normalizedQuery, mode: 'insensitive' } },
            ],
          },
      include: {
        owner: {
          select: {
            id: true,
            studentNumber: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    if (!vehicle) {
      res.status(404).json({ message: 'No registered vehicle found for this QR or plate.' });
      return;
    }

    if (vehicle.isFlagged) {
      res.status(403).json({
        action: 'BLOCKED',
        message: `SECURITY ALERT: Vehicle is flagged — ${vehicle.flagReason || 'Hold at gate'}`,
        vehicle,
      });
      return;
    }

    // Check if this vehicle currently has an active PARKED session
    const activeLog = await prisma.parkingLog.findFirst({
      where: {
        vehicleId: vehicle.id,
        status: ParkingStatus.PARKED,
      },
      orderBy: { timeIn: 'desc' },
    });

    if (activeLog) {
      // Log EXIT
      const updatedLog = await prisma.parkingLog.update({
        where: { id: activeLog.id },
        data: {
          timeOut: new Date(),
          status: ParkingStatus.EXITED,
          guardId: req.user.userId,
        },
        include: {
          vehicle: true,
          student: { select: { id: true, studentNumber: true, fullName: true } },
          guard: { select: { id: true, fullName: true } },
        },
      });

      res.json({
        action: 'EXITED',
        message: 'Exit logged. Verify helmet match before releasing vehicle.',
        log: updatedLog,
      });
      return;
    }

    // Log ENTRY
    const newLog = await prisma.parkingLog.create({
      data: {
        studentId: vehicle.ownerId,
        vehicleId: vehicle.id,
        guardId: req.user.userId,
        status: ParkingStatus.PARKED,
      },
      include: {
        vehicle: true,
        student: { select: { id: true, studentNumber: true, fullName: true } },
        guard: { select: { id: true, fullName: true } },
      },
    });

    res.status(201).json({
      action: 'PARKED',
      message: 'Entry logged successfully.',
      log: newLog,
    });
  } catch (error) {
    console.error('Scan vehicle error:', error);
    res.status(500).json({ message: 'Server error processing gate scan.' });
  }
};

export const getParkingLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }

    const statusParam = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';
    const validStatus = Object.values(ParkingStatus).includes(statusParam as ParkingStatus)
      ? (statusParam as ParkingStatus)
      : undefined;

    const logs = await prisma.parkingLog.findMany({
      where: {
        ...(req.user.role === Role.STUDENT ? { studentId: req.user.userId } : {}),
        ...(validStatus ? { status: validStatus } : {}),
      },
      include: {
        vehicle: {
          select: {
            id: true,
            type: true,
            registrationStatus: true,
            plateNumber: true,
            mvFileNumber: true,
            model: true,
            color: true,
            helmetBrand: true,
            helmetColor: true,
            isFlagged: true,
          },
        },
        student: {
          select: {
            id: true,
            studentNumber: true,
            fullName: true,
          },
        },
        guard: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
      orderBy: { timeIn: 'desc' },
      take: 100,
    });

    res.json({ logs });
  } catch (error) {
    console.error('Get parking logs error:', error);
    res.status(500).json({ message: 'Server error fetching parking logs.' });
  }
};

export const getDashboardStats = async (_req: Request, res: Response): Promise<void> => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [currentlyParked, totalEntriesToday, totalVehicles, flaggedVehicles] = await Promise.all([
      prisma.parkingLog.count({ where: { status: ParkingStatus.PARKED } }),
      prisma.parkingLog.count({ where: { timeIn: { gte: startOfToday } } }),
      prisma.vehicle.count(),
      prisma.vehicle.count({ where: { isFlagged: true } }),
    ]);

    res.json({
      stats: {
        currentlyParked,
        totalEntriesToday,
        totalVehicles,
        flaggedVehicles,
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ message: 'Server error fetching stats.' });
  }
};