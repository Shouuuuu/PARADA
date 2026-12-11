import { Router } from 'express';
import { Role } from '@prisma/client';
import { scanVehicle, getParkingLogs, getDashboardStats } from '../controllers/gate.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/scan', authorize(Role.GUARD, Role.ADMIN), scanVehicle);
router.get('/logs', authorize(Role.STUDENT, Role.GUARD, Role.ADMIN), getParkingLogs);
router.get('/stats', authorize(Role.GUARD, Role.ADMIN), getDashboardStats);

export default router;