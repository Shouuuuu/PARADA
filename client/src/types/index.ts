export type Role = 'STUDENT' | 'GUARD' | 'ADMIN';
export type VehicleType = 'MOTORCYCLE' | 'CAR';
export type RegistrationStatus = 'REGISTERED' | 'FOR_REGISTRATION';
export type ParkingStatus = 'PARKED' | 'EXITED' | 'FLAGGED';

export interface User {
  id: string;
  studentNumber: string | null;
  fullName: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface Vehicle {
  id: string;
  type: VehicleType;
  registrationStatus: RegistrationStatus;
  plateNumber: string | null;
  mvFileNumber: string | null;
  model: string;
  color: string;
  vehiclePhotoUrl?: string | null;
  helmetBrand?: string | null;
  helmetColor?: string | null;
  helmetPhotoUrl?: string | null;
  qrToken: string;
  isFlagged: boolean;
  flagReason?: string | null;
  createdAt: string;
  ownerId: string;
  owner?: Pick<User, 'id' | 'studentNumber' | 'fullName' | 'email'>;
}

export interface ParkingLog {
  id: string;
  timeIn: string;
  timeOut: string | null;
  status: ParkingStatus;
  studentId: string;
  vehicleId: string;
  guardId: string;
  vehicle: Vehicle;
  student: Pick<User, 'id' | 'studentNumber' | 'fullName'>;
  guard: Pick<User, 'id' | 'fullName'>;
}