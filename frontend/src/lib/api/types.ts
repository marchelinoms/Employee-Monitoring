// API Response types matching backend DTOs

export enum UserRole {
  EMPLOYEE = 'employee',
  HR = 'hr',
  ADMIN = 'admin',
}

export enum EmployeeStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  ON_LEAVE = 'on_leave',
}

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  LEAVE = 'leave',
  SICK = 'sick',
}

// Auth
export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface UserPayload {
  id: string;
  email: string;
  role: UserRole;
}

// Employee
export interface Employee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  joinDate: string;
  status: EmployeeStatus;
  position?: string;
  departmentId?: string;
  departmentName?: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmployeeRequest {
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  joinDate: string;
  position?: string;
  departmentId?: string;
  role?: UserRole;
}

export interface UpdateEmployeeRequest {
  employeeCode?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  joinDate?: string;
  position?: string;
  departmentId?: string;
  status?: EmployeeStatus;
  role?: UserRole;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Attendance
export interface AttendancePhoto {
  id: string;
  originalFilename: string;
  url: string;
  uploadedAt: string;
}

export interface Attendance {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  attendanceDate: string;
  checkInAt: string;
  checkOutAt?: string;
  status: AttendanceStatus;
  notes?: string;
  workLocation?: string;
  photos: AttendancePhoto[];
  createdAt: string;
}

export interface CreateAttendanceRequest {
  notes?: string;
  workLocation?: string;
}

export interface AttendanceSummary {
  totalPresent: number;
  totalAbsent: number;
  totalLeave: number;
  totalSick: number;
  period: string;
}

// Department
export interface Department {
  id: string;
  code: string;
  name: string;
  description?: string;
  isActive: boolean;
  employeeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDepartmentRequest {
  code: string;
  name: string;
  description?: string;
}
