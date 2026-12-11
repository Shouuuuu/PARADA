import { Request, Response } from 'express';
import { VehicleType, RegistrationStatus, Role } from '@prisma/client';
import prisma from '../config/db';

export const registerVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }

    const {
      type,
      registrationStatus,
      plateNumber,
      mvFileNumber,
      model,
      color,
      vehiclePhotoUrl,
      helmetBrand,
      helmetColor,
      helmetPhotoUrl,
    } = req.body;

    if (!type || !Object.values(VehicleType).includes(type)) {
      res.status(400).json({ message: 'Vehicle type must be MOTORCYCLE or CAR.' });
      return;
    }

    if (!model || !color) {
      res.status(400).json({ message: 'Vehicle model and color are required.' });
      return;
    }

    const status: RegistrationStatus =
      registrationStatus && Object.values(RegistrationStatus).includes(registrationStatus)
        ? registrationStatus
        : RegistrationStatus.REGISTERED;

    if (status === RegistrationStatus.REGISTERED && !plateNumber) {
      res.status(400).json({ message: 'Plate number is required for registered vehicles.' });
      return;
    }

    if (status === RegistrationStatus.FOR_REGISTRATION && !mvFileNumber) {
      res.status(400).json({ message: 'MV file number is required for unregistered vehicles.' });
      return;
    }

    const normalizedPlate = plateNumber ? plateNumber.toUpperCase().trim() : null;

    if (normalizedPlate) {
      const existingPlate = await prisma.vehicle.findUnique({
        where: { plateNumber: normalizedPlate },
      });

      if (existingPlate) {
        res.status(409).json({ message: 'This plate number is already registered.' });
        return;
      }
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        type,
        registrationStatus: status,
        plateNumber: normalizedPlate,
        mvFileNumber: mvFileNumber ? mvFileNumber.toUpperCase().trim() : null,
        model: model.trim(),
        color: color.trim(),
        vehiclePhotoUrl: vehiclePhotoUrl || null,
        helmetBrand: type === VehicleType.MOTORCYCLE && helmetBrand ? helmetBrand.trim() : null,
        helmetColor: type === VehicleType.MOTORCYCLE && helmetColor ? helmetColor.trim() : null,
        helmetPhotoUrl: type === VehicleType.MOTORCYCLE && helmetPhotoUrl ? helmetPhotoUrl : null,
        ownerId: req.user.userId,
      },
    });

    res.status(201).json({ vehicle });
  } catch (error) {
    console.error('Register vehicle error:', error);
    res.status(500).json({ message: 'Server error while registering vehicle.' });
  }
};

export const getMyVehicles = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }

    const vehicles = await prisma.vehicle.findMany({
      where: { ownerId: req.user.userId },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ vehicles });
  } catch (error) {
    console.error('Get my vehicles error:', error);
    res.status(500).json({ message: 'Server error fetching vehicles.' });
  }
};

export const getAllVehicles = async (req: Request, res: Response): Promise<void> => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const vehicles = await prisma.vehicle.findMany({
      where: search
        ? {
            OR: [
              { plateNumber: { contains: search, mode: 'insensitive' } },
              { mvFileNumber: { contains: search, mode: 'insensitive' } },
              { model: { contains: search, mode: 'insensitive' } },
              { owner: { fullName: { contains: search, mode: 'insensitive' } } },
              { owner: { studentNumber: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : undefined,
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
      orderBy: { createdAt: 'desc' },
    });

    res.json({ vehicles });
  } catch (error) {
    console.error('Get all vehicles error:', error);
    res.status(500).json({ message: 'Server error fetching all vehicles.' });
  }
};

export const toggleVehicleFlag = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { isFlagged, flagReason } = req.body;

    if (typeof isFlagged !== 'boolean') {
      res.status(400).json({ message: 'isFlagged boolean is required.' });
      return;
    }

    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        isFlagged,
        flagReason: isFlagged ? flagReason?.trim() || 'Flagged by campus security' : null,
      },
    });

    res.json({ vehicle });
  } catch (error) {
    console.error('Toggle vehicle flag error:', error);
    res.status(500).json({ message: 'Server error updating flag status.' });
  }
};

export const deleteVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }

    const id = String(req.params.id);

    const vehicle = await prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) {
      res.status(404).json({ message: 'Vehicle not found.' });
      return;
    }

    if (req.user.role !== Role.ADMIN && vehicle.ownerId !== req.user.userId) {
      res.status(403).json({ message: 'Forbidden. You can only delete your own vehicle.' });
      return;
    }

    await prisma.vehicle.delete({ where: { id } });
    res.json({ message: 'Vehicle removed successfully.' });
  } catch (error) {
    console.error('Delete vehicle error:', error);
    res.status(500).json({ message: 'Server error deleting vehicle.' });
  }
};