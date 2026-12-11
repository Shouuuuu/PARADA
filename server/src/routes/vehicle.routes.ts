import { Router } from 'express';
import { Role } from '@prisma/client';
import {
  registerVehicle,
  getMyVehicles,
  getAllVehicles,
  toggleVehicleFlag,
  deleteVehicle,
} from '../controllers/vehicle.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', authorize(Role.STUDENT, Role.ADMIN), registerVehicle);
router.get('/my', authorize(Role.STUDENT), getMyVehicles);
router.get('/', authorize(Role.GUARD, Role.ADMIN), getAllVehicles);
router.patch('/:id/flag', authorize(Role.GUARD, Role.ADMIN), toggleVehicleFlag);
router.delete('/:id', authorize(Role.STUDENT, Role.ADMIN), deleteVehicle);

export default router;