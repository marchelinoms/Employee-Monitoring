import apiClient from './client';
import type {
  LoginRequest,
  TokenResponse,
  UserPayload,
  Employee,
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
  PaginatedResponse,
  Attendance,
  CreateAttendanceRequest,
  AttendanceSummary,
  Department,
  CreateDepartmentRequest,
} from './types';

// Auth API
export const authApi = {
  login: (data: LoginRequest): Promise<TokenResponse> =>
    apiClient.post('/auth/login', data),

  refresh: (refreshToken: string): Promise<TokenResponse> =>
    apiClient.post('/auth/refresh', { refreshToken }),

  logout: (refreshToken?: string): Promise<void> =>
    apiClient.post('/auth/logout', refreshToken ? { refreshToken } : undefined),

  me: (): Promise<UserPayload> =>
    apiClient.post('/auth/me'),
};

// Employee API
export const employeeApi = {
  getAll: (params?: {
    search?: string;
    departmentId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Employee>> => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set('search', params.search);
    if (params?.departmentId) searchParams.set('departmentId', params.departmentId);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    const query = searchParams.toString();
    return apiClient.get(`/employees${query ? `?${query}` : ''}`);
  },

  getById: (id: string): Promise<Employee> =>
    apiClient.get(`/employees/${id}`),

  getMyProfile: (): Promise<Employee> =>
    apiClient.get('/employees/me'),

  create: (data: CreateEmployeeRequest): Promise<Employee> =>
    apiClient.post('/employees', data),

  update: (id: string, data: UpdateEmployeeRequest): Promise<Employee> =>
    apiClient.patch(`/employees/${id}`, data),

  deactivate: (id: string): Promise<void> =>
    apiClient.post(`/employees/${id}/deactivate`),

  activate: (id: string): Promise<void> =>
    apiClient.post(`/employees/${id}/activate`),
};

// Attendance API
export const attendanceApi = {
  checkIn: (data: CreateAttendanceRequest, photo?: File): Promise<Attendance> => {
    const formData = new FormData();
    if (data.notes) formData.append('notes', data.notes);
    if (data.workLocation) formData.append('workLocation', data.workLocation);
    if (photo) formData.append('photo', photo);
    return apiClient.postFormData('/attendance/check-in', formData);
  },

  checkOut: (notes?: string): Promise<Attendance> =>
    apiClient.post('/attendance/check-out', notes ? { notes } : undefined),

  uploadPhoto: (attendanceId: string, photo: File): Promise<Attendance> => {
    const formData = new FormData();
    formData.append('photo', photo);
    return apiClient.postFormData(`/attendance/${attendanceId}/upload-photo`, formData);
  },

  getTodayStatus: (): Promise<Attendance | null> =>
    apiClient.get('/attendance/today'),

  getMyHistory: (params?: {
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Attendance>> => {
    const searchParams = new URLSearchParams();
    if (params?.startDate) searchParams.set('startDate', params.startDate);
    if (params?.endDate) searchParams.set('endDate', params.endDate);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    const query = searchParams.toString();
    return apiClient.get(`/attendance/my-history${query ? `?${query}` : ''}`);
  },

  getAll: (params?: {
    employeeId?: string;
    departmentId?: string;
    date?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Attendance>> => {
    const searchParams = new URLSearchParams();
    if (params?.employeeId) searchParams.set('employeeId', params.employeeId);
    if (params?.departmentId) searchParams.set('departmentId', params.departmentId);
    if (params?.date) searchParams.set('date', params.date);
    if (params?.startDate) searchParams.set('startDate', params.startDate);
    if (params?.endDate) searchParams.set('endDate', params.endDate);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    const query = searchParams.toString();
    return apiClient.get(`/attendance${query ? `?${query}` : ''}`);
  },

  getById: (id: string): Promise<Attendance> =>
    apiClient.get(`/attendance/${id}`),

  getSummary: (startDate: string, endDate: string, departmentId?: string): Promise<AttendanceSummary> => {
    const searchParams = new URLSearchParams({ startDate, endDate });
    if (departmentId) searchParams.set('departmentId', departmentId);
    return apiClient.get(`/attendance/summary?${searchParams.toString()}`);
  },
};

// Department API
export const departmentApi = {
  getAll: (): Promise<Department[]> =>
    apiClient.get('/departments'),

  getById: (id: string): Promise<Department> =>
    apiClient.get(`/departments/${id}`),

  create: (data: CreateDepartmentRequest): Promise<Department> =>
    apiClient.post('/departments', data),

  update: (id: string, data: Partial<CreateDepartmentRequest>): Promise<Department> =>
    apiClient.patch(`/departments/${id}`, data),

  deactivate: (id: string): Promise<void> =>
    apiClient.post(`/departments/${id}/deactivate`),
};

export { default as apiClient } from './client';
export * from './types';
